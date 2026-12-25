// Draws the two live panels from public data: telemetry.svg (Codeforces, LeetCode and
// CodeChef ratings) and activity.svg (active days coding: GitHub, Codeforces, LeetCode and
// CodeChef, day by day). The workflow runs this every
// day and publishes ../out to the output branch, which the README's live pictures point at.
//
//   node live.mjs           fetch, draw into ../out
//   node live.mjs --seed    also save the fetched numbers as seed.json (the last fallback)

import { writeFileSync } from 'node:fs';
import { C, core, hot, svg, save, stage, panel, tube, n1 } from './lib/kit.mjs';
import { Type } from './lib/text.mjs';
import { collect, ACCOUNTS } from './lib/data.mjs';

const OUT = new URL('../out/', import.meta.url);
const path = (name) => new URL(name, OUT).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const title = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const fmt = (n) => Number(n).toLocaleString('en-US');

/* A number whose digits roll up like an odometer when the picture loads. */
let clipN = 0;
function rolling(t, str, { x, y, size, font = 'display', weight = 600, fill = C.text, delay = 0 }) {
  const opts = { font, weight, size };
  const lh = Math.round(size * 1.2);
  const id = `roll${clipN++}`;
  let cx = x;
  const parts = [];
  [...str].forEach((ch, i) => {
    const w = t.width(ch, opts);
    if (/\d/.test(ch)) {
      const d = Number(ch);
      const last = 10 + d; // one full turn, then on to the digit
      const strip = Array.from({ length: last + 1 }, (_, k) => t.text(String(k % 10), { ...opts, x: cx + w / 2, y: y + (k - last) * lh, anchor: 'middle' })).join('');
      parts.push(`<g class="roll r${lh}x${last}" style="animation-delay:${(delay + i * 0.09).toFixed(2)}s">${strip}</g>`);
    } else parts.push(t.text(ch, { ...opts, x: cx, y }));
    cx += w;
  });
  const clip = `<clipPath id="${id}"><rect x="${n1(x - 4)}" y="${n1(y - size * 1.02)}" width="${n1(cx - x + 8)}" height="${n1(size * 1.3)}"/></clipPath>`;
  return { svg: `<g clip-path="url(#${id})" fill="${fill}">${parts.join('')}</g>`, defs: clip, width: cx - x, lh };
}
const rollCss = (lhs) =>
  `\n.roll{animation:1.7s cubic-bezier(.16,.84,.24,1) both}` +
  [...new Set([lhs].flat())].flatMap((lh) => Array.from({ length: 10 }, (_, d) => `\n.r${lh}x${10 + d}{animation-name:r${lh}x${10 + d}}@keyframes r${lh}x${10 + d}{from{transform:translateY(${(10 + d) * lh}px)}}`)).join('');

/* A neon line over a shade, drawn in when the picture loads. */
function neonLine(pts, color, { shadeTo, delay = 0, width = 2.2, shadeId }) {
  const d = `M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}`;
  const area = shadeTo != null ? `<path class="shade" style="animation-delay:${(delay + 0.9).toFixed(2)}s" d="${d}L${n1(pts.at(-1)[0])} ${shadeTo}L${n1(pts[0][0])} ${shadeTo}Z" fill="url(#${shadeId})"/>` : '';
  const anim = `class="draw" style="animation-delay:${delay.toFixed(2)}s" pathLength="100"`;
  return `${area}<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path ${anim} d="${d}" stroke="${color}" stroke-opacity=".22" stroke-width="${width + 4.5}"/><path ${anim} d="${d}" stroke="${color}" stroke-width="${width}"/><path ${anim} d="${d}" stroke="${core(color, 0.45)}" stroke-width="1"/></g>`;
}
const shadeGrad = (id, color) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".13"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
const LINE_CSS = `
.draw{stroke-dasharray:100 100;animation:draw 2.2s cubic-bezier(.3,.7,.2,1) both}
@keyframes draw{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}
.shade{animation:fade 1.2s ease-out both}
@keyframes fade{from{opacity:0}}
.pop{animation:pop .5s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:center}
@keyframes pop{from{opacity:0;transform:scale(.3)}}
.pulse{animation:pulse 2s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes pulse{from{transform:scale(1);opacity:.85}to{transform:scale(3.4);opacity:0}}`;

const star = (x, y, r, color) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${n1(x + rr * Math.cos(a))} ${n1(y + rr * Math.sin(a))}`;
  });
  return `<path d="M${pts.join('L')}Z" fill="${color}"/>`;
};

/* ---------------------------------------------------------------- Telemetry */
function telemetry(data) {
  const t = new Type('t');
  const W = 880;
  const { codeforces: cf, leetcode: lc, codechef: cc } = data;
  const CF_COLORS = [C.blue, C.red, C.green];
  const defs = [];
  const best = [...cf.accounts].sort((a, b) => b.rating - a.rating)[0];
  const rounds = cf.accounts.reduce((s, a) => s + a.history.length, 0);
  const tileW = 274, tileH = 152, gap = 13;
  let lhRoll = 0;

  const spark = (hist, x0, y0, w, h, color, delay) => {
    if (!hist || hist.length < 2) return '';
    const vs = hist.map((p) => p[1]);
    const lo = Math.min(...vs), hi = Math.max(...vs);
    const pts = hist.map((p, i) => [x0 + (i / (hist.length - 1)) * w, y0 + h - ((p[1] - lo) / Math.max(1, hi - lo)) * h]);
    const id = `sp${defs.length}`;
    defs.push(shadeGrad(id, color));
    const [ex, ey] = pts.at(-1);
    return `${neonLine(pts, color, { shadeTo: y0 + h + 6, delay, width: 1.8, shadeId: id })}<g class="pop" style="animation-delay:${(delay + 1.9).toFixed(2)}s"><circle cx="${n1(ex)}" cy="${n1(ey)}" r="3.2" fill="${core(color, 0.4)}"/></g><circle class="pulse" cx="${n1(ex)}" cy="${n1(ey)}" r="3.2" fill="${color}"/>`;
  };

  const tile = (i, { label, handle, color, value, line1, line2, hist }) => {
    const x = 16 + i * (tileW + gap), y = 16;
    const num = rolling(t, String(value), { x: x + 22, y: y + 86, size: 40, delay: 0.2 + i * 0.15 });
    lhRoll = num.lh;
    defs.push(num.defs);
    return `${panel(x, y, tileW, tileH, { r: 18 })}
${tube(`M${x + 22} ${y + 1.4}H${x + 82}`, color, { width: 2.6 })}
${t.text(label, { x: x + 22, y: y + 32, font: 'mono', weight: 600, size: 11, spacing: 1.6, attrs: `fill="${core(color, 0.55)}"` })}
${t.text(handle, { x: x + tileW - 20, y: y + 32, anchor: 'end', font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text3}"` })}
${num.svg}
${spark(hist, x + tileW - 104, y + 52, 82, 34, color, 0.5 + i * 0.2)}
${line1(x + 22, y + 114)}
${t.text(line2, { x: x + 22, y: y + 136, font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text3}"` })}`;
  };
  const text13 = (s, color = C.text2) => (x, y) => t.text(s, { x, y, size: 13.5, weight: 500, attrs: `fill="${color}"` });
  const tiles = [
    tile(0, {
      label: 'CODEFORCES',
      handle: best.handle,
      color: C.blue,
      value: best.rating,
      line1: text13(`${title(best.rank)}  ·  max ${best.maxRating}`),
      line2: `${cf.accounts.length} accounts · ${rounds} rated rounds`,
      hist: best.history,
    }),
    tile(1, {
      label: 'LEETCODE',
      handle: ACCOUNTS.leetcode,
      color: C.pink,
      value: lc.rating,
      line1: text13(`Top ${lc.topPct.toFixed(2)}%  ·  max ${lc.maxRating}`),
      line2: `${fmt(lc.solved)} solved · ${lc.contests} contests`,
      hist: lc.history,
    }),
    tile(2, {
      label: 'CODECHEF',
      handle: ACCOUNTS.codechef,
      color: C.green,
      value: cc.rating,
      line1: (x, y) => Array.from({ length: cc.stars }, (_, k) => star(x + 6 + k * 15, y - 5, 6, core(C.green, 0.5))).join('') + t.text(`·  max ${cc.maxRating}`, { x: x + cc.stars * 15 + 8, y, size: 13.5, weight: 500, attrs: `fill="${C.text2}"` }),
      line2: `${cc.solved ?? '?'} solved · ${cc.contests} contests`,
      hist: cc.history,
    }),
  ];

  // The Codeforces rating chart: every account, over the rank bands.
  const py = 16 + tileH + 14, ph = 268;
  const px0 = 16 + 58, px1 = W - 16 - 84, pt = py + 58, pb = py + ph - 38;
  const all = cf.accounts.flatMap((a) => a.history);
  const lo = Math.floor((Math.min(...all.map((p) => p[1])) - 60) / 100) * 100;
  const hi = Math.ceil((Math.max(...all.map((p) => p[1])) + 60) / 100) * 100;
  const t0 = Math.min(...all.map((p) => p[0])) - 86400 * 20, t1 = Date.now() / 1000;
  const X = (s) => px0 + ((s - t0) / (t1 - t0)) * (px1 - px0);
  const Y = (r) => pb - ((r - lo) / (hi - lo)) * (pb - pt);
  const bands = [
    [0, 1200, 'NEWBIE', '#9a9ab0'],
    [1200, 1400, 'PUPIL', C.green],
    [1400, 1600, 'SPECIALIST', C.cyan],
    [1600, 1900, 'EXPERT', C.blue],
    [1900, 2100, 'CANDIDATE MASTER', C.violet],
    [2100, 9999, 'MASTER', C.amber],
  ]
    .filter(([a, b]) => b > lo && a < hi)
    .map(([a, b, name, color]) => {
      const ya = Y(Math.min(b, hi)), yb = Y(Math.max(a, lo));
      return `<rect x="${px0}" y="${n1(ya)}" width="${px1 - px0}" height="${n1(yb - ya)}" fill="${color}" fill-opacity=".055"/><path d="M${px0} ${n1(yb)}H${px1}" stroke="${color}" stroke-opacity=".25" stroke-width="1.2" stroke-dasharray="2 4"/>${t.text(name, { x: px1 + 12, y: (ya + yb) / 2 + 3.5, font: 'mono', weight: 600, size: 9, spacing: 1, attrs: `fill="${color}" fill-opacity=".8"` })}`;
    })
    .join('');
  const grid = [];
  for (let r = lo; r <= hi; r += 100) {
    if ((r - lo) % 200 && hi - lo > 600) continue;
    grid.push(`${t.text(String(r), { x: px0 - 12, y: Y(r) + 3.5, anchor: 'end', font: 'mono', weight: 500, size: 10, attrs: `fill="${C.text3}"` })}`);
  }
  const years = [];
  const startYear = new Date(t0 * 1000).getUTCFullYear(), endYear = new Date(t1 * 1000).getUTCFullYear();
  for (let yy = startYear; yy <= endYear; yy++)
    for (const m of [0, 6]) {
      const s = Date.UTC(yy, m, 1) / 1000;
      if (s < t0 || s > t1) continue;
      years.push(`<path d="M${n1(X(s))} ${pt}V${pb}" stroke="${C.hair}" stroke-opacity=".07" stroke-width="1.2"/>${t.text(m ? `Jul ${yy}` : String(yy), { x: X(s), y: pb + 20, anchor: 'middle', font: 'mono', weight: m ? 500 : 600, size: 10, attrs: `fill="${m ? C.text3 : C.text2}"` })}`);
    }
  const order = cf.accounts.map((a, i) => i).sort((a, b) => cf.accounts[a].rating - cf.accounts[b].rating);
  const lines = order
    .map((i) => {
      const a = cf.accounts[i];
      const color = CF_COLORS[i];
      if (!a.history.length) return '';
      const pts = a.history.map(([s, r]) => [X(s), Y(r)]);
      const id = `cf${i}`;
      defs.push(shadeGrad(id, color));
      const delay = 0.3 + i * 0.35;
      const dots = pts.map(([x, y], k) => `<circle class="pop" style="animation-delay:${(delay + 0.4 + (k / pts.length) * 1.8).toFixed(2)}s" cx="${n1(x)}" cy="${n1(y)}" r="2.3" fill="${core(color, 0.5)}"/>`).join('');
      const [ex, ey] = pts.at(-1);
      return `${neonLine(pts, color, { shadeTo: pb, delay, shadeId: id })}${dots}<circle class="pulse" cx="${n1(ex)}" cy="${n1(ey)}" r="4" fill="${color}"/><circle cx="${n1(ex)}" cy="${n1(ey)}" r="4.2" fill="${core(color, 0.35)}" stroke="${color}" stroke-width="1.4"/>`;
    })
    .join('');
  let lx = W - 16 - 22;
  const legend = cf.accounts
    .map((a, i) => ({ a, i }))
    .reverse()
    .map(({ a, i }) => {
      const label = `${a.handle} ${a.rating}`;
      const w = t.width(label, { font: 'mono', weight: 500, size: 10.5 });
      lx -= w;
      const s = `${tube(`M${n1(lx - 24)} ${py + 28}H${n1(lx - 8)}`, CF_COLORS[i], { width: 2.6 })}${t.text(a.handle, { x: lx, y: py + 32, font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text2}"` })}${t.text(String(a.rating), { x: lx + w, y: py + 32, anchor: 'end', font: 'mono', weight: 700, size: 10.5, attrs: `fill="${core(CF_COLORS[i], 0.55)}"` })}`;
      lx -= 44;
      return s;
    })
    .join('');
  const H = py + ph + 16;
  const chart = `${panel(16, py, W - 32, ph, { r: 18 })}
${t.text('CODEFORCES RATING  ·  3 ACCOUNTS', { x: 38, y: py + 32, font: 'mono', weight: 600, size: 11, spacing: 1.4, attrs: `fill="${C.text3}"` })}
${legend}
${bands}${years.join('')}${grid.join('')}
${lines}
${t.text(`updated ${day(data.renderedAt)}`, { x: W - 38, y: py + ph - 14, anchor: 'end', font: 'mono', weight: 500, size: 9.5, attrs: `fill="${C.text3}"` })}`;
  const css = LINE_CSS + rollCss(lhRoll);
  const body = `${stage(W, H, 22)}${tiles.join('\n')}\n${chart}${panel(0.5, 0.5, W - 1, H - 1, { r: 22, fill: 'none' })}`;
  return svg({
    w: W,
    h: H,
    title: 'Competitive programming telemetry',
    desc: `Codeforces: ${best.rating}, ${best.rank} (max ${best.maxRating}) on ${best.handle}; ${cf.accounts.map((a) => `${a.handle} ${a.rating}`).join(', ')}. LeetCode: ${lc.rating}, top ${lc.topPct}% (max ${lc.maxRating}), ${lc.solved} solved, ${lc.contests} contests. CodeChef: ${cc.rating}, ${cc.stars} stars (max ${cc.maxRating}), ${cc.solved} solved. Updated ${day(data.renderedAt)}.`,
    css,
    defs: defs.join(''),
    body,
    type: t,
  });
}

/* ----------------------------------------------------------------- Activity */
// Active days coding: GitHub contributions and the submissions on Codeforces (every account
// together), LeetCode and CodeChef. The summary and the tiles count all time; the chart and the
// heatmap show the last year, over the calendar GitHub shows.
const SOURCES = [
  { key: 'github', name: 'GitHub', what: 'contributions', color: C.green },
  { key: 'codeforces', name: 'Codeforces', what: 'submissions', color: C.blue },
  { key: 'leetcode', name: 'LeetCode', what: 'submissions', color: C.pink },
  { key: 'codechef', name: 'CodeChef', what: 'submissions', color: C.red },
];
function activity(data) {
  const t = new Type('v');
  const W = 880;
  // Every active day each platform has on record. GitHub's all-time list also takes in the
  // last-year calendar, in case an older data.json has no allDays.
  const maps = SOURCES.map(({ key }) => new Map([...(key === 'github' ? data.github.allDays ?? [] : []), ...(data[key]?.days ?? [])].filter((d) => d[1] > 0)));
  const per = SOURCES.map((s, k) => {
    const list = [...maps[k]].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return { ...s, days: list.length, total: list.reduce((sum, d) => sum + d[1], 0), since: list[0]?.[0].slice(0, 4) };
  });
  // All time, every platform together: a day counts when any of them has activity.
  const union = [...new Set(maps.flatMap((m) => [...m.keys()]))].sort();
  let longest = 0, run = 0;
  union.forEach((d, i) => {
    run = i && Date.parse(d) - Date.parse(union[i - 1]) === 86400000 ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  const firstDay = union[0] ?? data.github.days[0][0];
  const sinceAll = `${MONTHS[Number(firstDay.slice(5, 7)) - 1]} ${firstDay.slice(0, 4)}`;
  const actions = per.reduce((s, p) => s + p.total, 0);
  // The last year, day by day, for the chart and the heatmap.
  const dates = data.github.days.map((d) => d[0]);
  const counts = dates.map((date) => maps.map((m) => m.get(date) ?? 0));
  const totals = counts.map((c) => c.reduce((s, n) => s + n, 0));
  const defs = [];
  const rollLh = new Set();

  // Summary: every platform together, all time, and how the activity splits between them.
  const sy = 16, sh = 88, sx = 16, sw = W - 32;
  const big = rolling(t, fmt(union.length), { x: sx + 22, y: sy + 70, size: 38, delay: 0.15 });
  rollLh.add(big.lh);
  defs.push(big.defs);
  const daysX = sx + 22 + big.width + 9;
  const midX = daysX + t.width('days', { size: 15, weight: 500 }) + 34;
  const barW = 352, barX = sx + sw - 22 - barW, barY = sy + 44, barH = 9;
  let bx = barX;
  const gap = 3, usable = barW - gap * (per.filter((p) => p.total).length - 1);
  const segs = per
    .filter((p) => p.total)
    .map((p, j) => {
      const w = Math.max(4, (p.total / actions) * usable);
      const s = `<g class="grow" style="animation-delay:${(0.5 + j * 0.18).toFixed(2)}s"><rect x="${n1(bx)}" y="${barY}" width="${n1(w)}" height="${barH}" rx="4.5" fill="${p.color}" filter="url(#glow)" opacity=".55"/><rect x="${n1(bx)}" y="${barY}" width="${n1(w)}" height="${barH}" rx="4.5" fill="${p.color}"/><rect x="${n1(bx + 2)}" y="${barY + 3.5}" width="${n1(Math.max(0, w - 4))}" height="2" rx="1" fill="${hot(p.color, 0.7)}"/></g>`;
      bx += w + gap;
      return s;
    })
    .join('');
  // Shares under the bar, spread across its width.
  const shareItems = per.map((p) => ({ p, label: `${p.name} ${Math.round((p.total / Math.max(1, actions)) * 100)}%` }));
  const shareW = shareItems.reduce((s, { label }) => s + 12 + t.width(label, { font: 'mono', weight: 500, size: 10 }), 0);
  const shareGap = (barW - shareW) / (shareItems.length - 1);
  let shx = barX;
  const shares = shareItems
    .map(({ p, label }) => {
      const s = `<circle cx="${n1(shx + 3.5)}" cy="${sy + 70 - 3.5}" r="3.5" fill="${p.color}"/>${t.text(label, { x: shx + 12, y: sy + 70, font: 'mono', weight: 500, size: 10, attrs: `fill="${C.text2}"` })}`;
      shx += 12 + t.width(label, { font: 'mono', weight: 500, size: 10 }) + shareGap;
      return s;
    })
    .join('');
  const summary = `${panel(sx, sy, sw, sh, { r: 16 })}${tube(`M${sx + 22} ${sy + 1.4}H${sx + 92}`, C.violet, { width: 2.6 })}
${t.text('ACTIVE DAYS CODING', { x: sx + 22, y: sy + 28, font: 'mono', weight: 600, size: 10.5, spacing: 1.3, attrs: `fill="${core(C.violet)}"` })}
${t.text('all time', { x: sx + 22 + t.width('ACTIVE DAYS CODING', { font: 'mono', weight: 600, size: 10.5, spacing: 1.3 }) + 12, y: sy + 28, font: 'mono', weight: 500, size: 10, attrs: `fill="${C.text3}"` })}
${big.svg}${t.text('days', { x: daysX, y: sy + 70, size: 15, weight: 500, attrs: `fill="${C.text2}"` })}
${t.text(`longest streak ${longest} days`, { x: midX, y: sy + 52, size: 13.5, weight: 500, attrs: `fill="${C.text2}"` })}
${t.text(`since ${sinceAll}  ·  ${per.filter((p) => p.days).length} platforms`, { x: midX, y: sy + 71, size: 11.5, weight: 400, attrs: `fill="${C.text3}"` })}
${t.text(`${fmt(actions)} contributions and submissions`, { x: barX + barW, y: sy + 28, anchor: 'end', font: 'mono', weight: 500, size: 10, attrs: `fill="${C.text3}"` })}
<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="4.5" fill="${C.hair}" fill-opacity=".06"/>${segs}${shares}`;

  // One tile per platform, all time.
  const ty = sy + sh + 12;
  const tileW = (W - 32 - 3 * 12) / 4, tileH = 104;
  // A line too long for its tile (once the counts grow) drops its "since" year.
  const fit = (s) => (t.width(s, { size: 11.5, weight: 400 }) > tileW - 36 ? s.replace(/ since \d{4}$/, '') : s);
  const tiles = per
    .map((p, i) => {
      const x = 16 + i * (tileW + 12), y = ty;
      const tag = p.key === 'codeforces' ? `${data.codeforces.accounts.length} accounts` : '';
      const sub = `${fmt(p.total)} ${p.what}${p.since ? ` since ${p.since}` : ''}`;
      const num = rolling(t, fmt(p.days), { x: x + 20, y: y + 74, size: 32, delay: 0.3 + i * 0.12 });
      rollLh.add(num.lh);
      defs.push(num.defs);
      return `${panel(x, y, tileW, tileH, { r: 16 })}${tube(`M${n1(x + 20)} ${y + 1.4}H${n1(x + 70)}`, p.color, { width: 2.6 })}
${t.text(p.name.toUpperCase(), { x: x + 20, y: y + 28, font: 'mono', weight: 600, size: 10.5, spacing: 1.3, attrs: `fill="${core(p.color)}"` })}
${tag ? t.text(tag, { x: x + tileW - 18, y: y + 28, anchor: 'end', font: 'mono', weight: 500, size: 10, attrs: `fill="${C.text3}"` }) : ''}
${num.svg}${t.text('days', { x: x + 20 + num.width + 8, y: y + 74, size: 13.5, weight: 500, attrs: `fill="${C.text2}"` })}
${t.text(fit(sub), { x: x + 20, y: y + 93, size: 11.5, weight: 400, attrs: `fill="${C.text3}"` })}`;
    })
    .join('');

  // Calendar: weeks as columns (Sunday on top), as GitHub lays it out.
  const first = new Date(dates[0] + 'T00:00:00Z');
  const offset = first.getUTCDay();
  const cell = 11, step = 14;
  const cols = Math.ceil((dates.length + offset) / 7);
  const gw = cols * step - (step - cell);
  const py = ty + tileH + 14;
  const gx0 = Math.round((W - gw) / 2) + 14;
  const lineTop = py + 56, lineH = 72;
  const gy0 = lineTop + lineH + 22;
  // Shades by quartile of the active days, as GitHub does, so a few very busy days don't
  // wash every other day out.
  const busy = totals.filter((n) => n > 0).sort((a, b) => a - b);
  const cuts = [0.25, 0.5, 0.75].map((p) => busy[Math.min(busy.length - 1, Math.floor(p * busy.length))] ?? 1);
  const level = (n) => (n === 0 ? 0 : 1 + cuts.filter((c) => n > c).length);
  const weekly = SOURCES.map(() => Array(cols).fill(0));
  const colGroups = Array.from({ length: cols }, () => []);
  dates.forEach((date, i) => {
    const k = i + offset;
    const c = Math.floor(k / 7), r = k % 7;
    counts[i].forEach((n, s) => (weekly[s][c] += n));
    const lvl = level(totals[i]);
    // Solid greens, light to deep, as on the portfolio: easy to tell apart from the empty days.
    const fill = lvl === 0 ? `fill="${C.hair}" fill-opacity=".06"` : `fill="${[null, hot(C.green, 0.32), hot(C.green, 0.6), C.green, core(C.green)][lvl]}"`;
    colGroups[c].push(`<rect x="${gx0 + c * step}" y="${gy0 + r * step}" width="${cell}" height="${cell}" rx="2.5" ${fill}/>`);
  });
  const cells = colGroups.map((g, c) => `<g class="col" style="animation-delay:${(0.3 + c * 0.018).toFixed(3)}s">${g.join('')}</g>`).join('');
  // A month is labelled at its first full week; a label too close to the next one is dropped.
  const marks = [];
  let lastM = -1;
  dates.forEach((date, i) => {
    const k = i + offset;
    const c = Math.floor(k / 7);
    const m = Number(date.slice(5, 7)) - 1;
    if (m !== lastM && k % 7 === 0 && c < cols - 1) {
      if (marks.length && c - marks.at(-1).c < 3) marks.pop();
      marks.push({ c, m });
      lastM = m;
    }
  });
  const months = marks.map(({ c, m }) => t.text(MONTHS[m], { x: gx0 + c * step, y: gy0 + 7 * step + 12, font: 'mono', weight: 500, size: 10, attrs: `fill="${C.text3}"` }));
  const dayLabels = [
    [1, 'Mon'],
    [3, 'Wed'],
    [5, 'Fri'],
  ].map(([r, s]) => t.text(s, { x: gx0 - 10, y: gy0 + r * step + 9, anchor: 'end', font: 'mono', weight: 500, size: 9.5, attrs: `fill="${C.text3}"` }));

  // One neon line per platform, week by week, on a shared scale. The busiest platform is
  // drawn first so the quieter ones stay on top of it.
  const wmax = Math.max(1, ...weekly.flat());
  const order = per.map((p, s) => s).sort((a, b) => per[b].total - per[a].total);
  const lines = order
    .map((s, j) => {
      const { color } = per[s];
      const pts = weekly[s].map((v, c) => [gx0 + c * step + cell / 2, lineTop + lineH - (v / wmax) * lineH]);
      const id = `wk${s}`;
      defs.push(shadeGrad(id, color));
      const [ex, ey] = pts.at(-1);
      const delay = 0.4 + j * 0.3;
      return `${neonLine(pts, color, { shadeTo: lineTop + lineH, delay, shadeId: id })}<g class="pop" style="animation-delay:${(delay + 2).toFixed(2)}s"><circle class="pulse" cx="${n1(ex)}" cy="${n1(ey)}" r="3.4" fill="${color}"/><circle cx="${n1(ex)}" cy="${n1(ey)}" r="3.6" fill="${core(color)}" stroke="${color}" stroke-width="1.4"/></g>`;
    })
    .join('');
  // Header: title on the left; on the right the legend, then when it was drawn.
  const hy = py + 32;
  const stamp = `updated ${day(data.renderedAt)}`;
  let lx = W - 38 - t.width(stamp, { font: 'mono', weight: 500, size: 10.5 }) - 30;
  const legend = [...per]
    .reverse()
    .map(({ name, color }) => {
      const w = t.width(name, { font: 'mono', weight: 500, size: 10.5 });
      lx -= w;
      const s = `${tube(`M${n1(lx - 24)} ${hy - 4}H${n1(lx - 8)}`, color, { width: 2.6 })}${t.text(name, { x: lx, y: hy, font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text2}"` })}`;
      lx -= 46;
      return s;
    })
    .join('');

  const ph = gy0 + 7 * step + 26 - py;
  const H = py + ph + 16;
  const scanW = 120;
  defs.push(`<linearGradient id="scan" x1="0" x2="1"><stop offset="0" stop-color="#8b7cf6" stop-opacity="0"/><stop offset=".5" stop-color="#8b7cf6" stop-opacity=".16"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></linearGradient><clipPath id="gridClip"><rect x="${gx0}" y="${gy0}" width="${gw}" height="${7 * step}"/></clipPath>`);
  const panelSvg = `${panel(16, py, W - 32, ph, { r: 18 })}
${t.text('LAST 12 MONTHS  ·  WEEK BY WEEK', { x: 38, y: hy, font: 'mono', weight: 600, size: 11, spacing: 1.4, attrs: `fill="${C.text3}"` })}
${legend}
${t.text(stamp, { x: W - 38, y: hy, anchor: 'end', font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text3}"` })}
<path d="M${gx0} ${lineTop + lineH + 0.6}H${gx0 + gw}" stroke="${C.hair}" stroke-opacity=".1" stroke-width="1.2"/>
${lines}
${cells}
<g clip-path="url(#gridClip)"><g class="scan"><rect x="${gx0 - scanW}" y="${gy0}" width="${scanW}" height="${7 * step}" fill="url(#scan)"/></g></g>
${dayLabels.join('')}${months.join('')}`;
  const css = `${LINE_CSS}${rollCss([...rollLh])}
.grow{animation:grow .9s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:left center}
@keyframes grow{from{transform:scaleX(0)}}
.col{animation:col .5s ease-out both}
@keyframes col{from{opacity:0}}
.scan{animation:scan 7s linear infinite;animation-delay:2.6s}
@keyframes scan{from{transform:translateX(0)}to{transform:translateX(${gw + scanW}px)}}`;
  const body = `${stage(W, H, 22)}${summary}\n${tiles}\n${panelSvg}${panel(0.5, 0.5, W - 1, H - 1, { r: 22, fill: 'none' })}`;
  return svg({
    w: W,
    h: H,
    title: 'Active days coding',
    desc: `${union.length} active days coding since ${sinceAll} on GitHub, Codeforces, LeetCode or CodeChef; longest streak ${longest} days. ${per.map((p) => `${p.name}${p.key === 'codeforces' ? ` (${data.codeforces.accounts.length} accounts)` : ''}: ${p.total} ${p.what} on ${p.days} days${p.since ? ` since ${p.since}` : ''}`).join('. ')}. The chart and the heatmap show the last 12 months. Updated ${day(data.renderedAt)}.`,
    css,
    defs: defs.join(''),
    body,
    type: t,
  });
}

/* ---------------------------------------------------------------------- Run */
const { data, notes } = await collect({ token: process.env.GITHUB_TOKEN });
for (const n of notes) console.warn('  ! ' + n);
for (const [name, content] of [
  ['telemetry.svg', telemetry(data)],
  ['activity.svg', activity(data)],
  ['data.json', JSON.stringify(data)],
]) {
  const bytes = save(path(name), content);
  console.log(`${name.padEnd(16)} ${(bytes / 1024).toFixed(1)} KB`);
}
if (process.argv.includes('--seed')) {
  writeFileSync(new URL('./seed.json', import.meta.url), JSON.stringify(data, null, 1) + '\n');
  console.log('seed.json updated');
}
