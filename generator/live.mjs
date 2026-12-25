// Draws the two live panels from public data: telemetry.svg (Codeforces, LeetCode and
// CodeChef ratings) and activity.svg (GitHub contributions). The workflow runs this every
// day and publishes ../out to the output branch, which the README's live pictures point at.
//
//   node live.mjs           fetch, draw into ../out
//   node live.mjs --seed    also save the fetched numbers as seed.json (the last fallback)

import { writeFileSync } from 'node:fs';
import { C, core, svg, save, stage, panel, tube, n1 } from './lib/kit.mjs';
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
      parts.push(`<g class="roll r${last}" style="animation-delay:${(delay + i * 0.09).toFixed(2)}s">${strip}</g>`);
    } else parts.push(t.text(ch, { ...opts, x: cx, y }));
    cx += w;
  });
  const clip = `<clipPath id="${id}"><rect x="${n1(x - 4)}" y="${n1(y - size * 1.02)}" width="${n1(cx - x + 8)}" height="${n1(size * 1.3)}"/></clipPath>`;
  return { svg: `<g clip-path="url(#${id})" fill="${fill}">${parts.join('')}</g>`, defs: clip, width: cx - x, lh };
}
const rollCss = (lh) =>
  `\n.roll{animation:1.7s cubic-bezier(.16,.84,.24,1) both}` + Array.from({ length: 10 }, (_, d) => `\n.r${10 + d}{animation-name:r${10 + d}}@keyframes r${10 + d}{from{transform:translateY(${(10 + d) * lh}px)}}`).join('');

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
function activity(data) {
  const t = new Type('v');
  const W = 880;
  const gh = data.github;
  const days = gh.days;
  const defs = [];
  // Stats over the calendar GitHub shows: the last year.
  const total = days.reduce((s, d) => s + d[1], 0);
  const active = days.filter((d) => d[1] > 0).length;
  let longest = 0, run = 0;
  for (const [, n] of days) {
    run = n > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const stats = [
    ['CONTRIBUTIONS', 'in the last year', total, '', C.green],
    ['ACTIVE DAYS', 'with a contribution', active, 'days', C.blue],
    ['LONGEST STREAK', 'in the last year', longest, 'days', C.pink],
    ['PUBLIC REPOS', `${gh.followers} followers`, gh.publicRepos, '', C.red],
  ];
  const tileW = (W - 32 - 3 * 12) / 4, tileH = 104;
  let lhRoll = 0;
  const tiles = stats
    .map(([label, sub, value, unit, color], i) => {
      const x = 16 + i * (tileW + 12), y = 16;
      const num = rolling(t, fmt(value), { x: x + 20, y: y + 74, size: 32, delay: 0.2 + i * 0.12 });
      lhRoll = num.lh;
      defs.push(num.defs);
      return `${panel(x, y, tileW, tileH, { r: 16 })}${tube(`M${n1(x + 20)} ${y + 1.4}H${n1(x + 70)}`, color, { width: 2.6 })}
${t.text(label, { x: x + 20, y: y + 28, font: 'mono', weight: 600, size: 10.5, spacing: 1.3, attrs: `fill="${core(color, 0.55)}"` })}
${num.svg}${unit ? t.text(unit, { x: x + 20 + num.width + 8, y: y + 74, size: 13.5, weight: 500, attrs: `fill="${C.text2}"` }) : ''}
${t.text(sub, { x: x + 20, y: y + 93, size: 11.5, weight: 400, attrs: `fill="${C.text3}"` })}`;
    })
    .join('');

  // Calendar: weeks as columns (Sunday on top), as GitHub lays it out.
  const first = new Date(days[0][0] + 'T00:00:00Z');
  const offset = first.getUTCDay();
  const cell = 11, step = 14;
  const cols = Math.ceil((days.length + offset) / 7);
  const gw = cols * step - (step - cell);
  const py = 16 + tileH + 14;
  const gx0 = Math.round((W - gw) / 2) + 14;
  const lineTop = py + 52, lineH = 62;
  const gy0 = lineTop + lineH + 22;
  const max = Math.max(1, ...days.map((d) => d[1]));
  const weekly = Array(cols).fill(0);
  let cells = '';
  const colGroups = Array.from({ length: cols }, () => []);
  days.forEach(([date, n], i) => {
    const k = i + offset;
    const c = Math.floor(k / 7), r = k % 7;
    weekly[c] += n;
    const lvl = n === 0 ? 0 : Math.min(4, Math.ceil((4 * n) / max));
    const fill = lvl === 0 ? `fill="${C.hair}" fill-opacity=".06"` : lvl === 4 ? `fill="${core(C.green, 0.6)}"` : `fill="${C.green}" fill-opacity="${[0, 0.3, 0.55, 0.8][lvl]}"`;
    colGroups[c].push(`<rect x="${gx0 + c * step}" y="${gy0 + r * step}" width="${cell}" height="${cell}" rx="2.5" ${fill}/>`);
  });
  cells = colGroups.map((g, c) => `<g class="col" style="animation-delay:${(0.3 + c * 0.018).toFixed(3)}s">${g.join('')}</g>`).join('');
  // A month is labelled at its first full week; a label too close to the next one is dropped.
  const marks = [];
  let lastM = -1;
  days.forEach(([date], i) => {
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
  const wmax = Math.max(1, ...weekly);
  const pts = weekly.map((v, c) => [gx0 + c * step + cell / 2, lineTop + lineH - (v / wmax) * lineH]);
  defs.push(shadeGrad('wk', C.blue));
  const peak = weekly.indexOf(wmax);
  const ph = gy0 + 7 * step + 26 - py;
  const H = py + ph + 16;
  const scanW = 120;
  defs.push(`<linearGradient id="scan" x1="0" x2="1"><stop offset="0" stop-color="#8b7cf6" stop-opacity="0"/><stop offset=".5" stop-color="#8b7cf6" stop-opacity=".14"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></linearGradient><clipPath id="gridClip"><rect x="${gx0}" y="${gy0}" width="${gw}" height="${7 * step}"/></clipPath>`);
  const panelSvg = `${panel(16, py, W - 32, ph, { r: 18 })}
${t.text('CONTRIBUTIONS  ·  WEEK BY WEEK', { x: 38, y: py + 32, font: 'mono', weight: 600, size: 11, spacing: 1.4, attrs: `fill="${C.text3}"` })}
${t.text(`best week ${weekly[peak]}  ·  updated ${day(data.renderedAt)}`, { x: W - 38, y: py + 32, anchor: 'end', font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text3}"` })}
<path d="M${gx0} ${lineTop + lineH + 0.6}H${gx0 + gw}" stroke="${C.hair}" stroke-opacity=".1" stroke-width="1.2"/>
${neonLine(pts, C.blue, { shadeTo: lineTop + lineH, delay: 0.4, shadeId: 'wk' })}
<circle class="pulse" cx="${n1(pts[peak][0])}" cy="${n1(pts[peak][1])}" r="3.6" fill="${C.blue}"/><circle cx="${n1(pts[peak][0])}" cy="${n1(pts[peak][1])}" r="3.8" fill="${core(C.blue, 0.4)}" stroke="${C.blue}" stroke-width="1.4"/>
${cells}
<g clip-path="url(#gridClip)"><g class="scan"><rect x="${gx0 - scanW}" y="${gy0}" width="${scanW}" height="${7 * step}" fill="url(#scan)"/></g></g>
${dayLabels.join('')}${months.join('')}`;
  const css = `${LINE_CSS}${rollCss(lhRoll)}
.col{animation:col .5s ease-out both}
@keyframes col{from{opacity:0}}
.scan{animation:scan 7s linear infinite;animation-delay:2.6s}
@keyframes scan{from{transform:translateX(0)}to{transform:translateX(${gw + scanW}px)}}`;
  const body = `${stage(W, H, 22)}${tiles}\n${panelSvg}${panel(0.5, 0.5, W - 1, H - 1, { r: 22, fill: 'none' })}`;
  return svg({
    w: W,
    h: H,
    title: 'GitHub activity',
    desc: `${total} contributions in the last year, on ${active} days; longest streak ${longest} days; ${gh.publicRepos} public repositories. Updated ${day(data.renderedAt)}.`,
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
