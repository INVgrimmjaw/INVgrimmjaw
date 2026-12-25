// The small animated scene at the top of each project card: a picture of what the project
// does, drawn in a 408 x 132 window. Each scene returns { body, css, defs }.
//
// Things that move do so with CSS keyframes or SMIL; nothing that moves carries a filter,
// because a filtered element is redrawn through the filter on every frame. Glows on moving
// things are radial gradients instead.

import { C, NEON, core, n1 } from './kit.mjs';

export const SW = 408;
export const SH = 132;

/** A small deterministic random generator, so every build draws the same picture. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const halo = (id, color) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".95"/><stop offset=".35" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

const heart = (s = 1) =>
  `M0 ${n1(4 * s)}C${n1(-6 * s)} ${n1(-1 * s)} ${n1(-7 * s)} ${n1(-5 * s)} ${n1(-4 * s)} ${n1(-7 * s)}C${n1(-2 * s)} ${n1(-8.4 * s)} 0 ${n1(-7 * s)} 0 ${n1(-5 * s)}C0 ${n1(-7 * s)} ${n1(2 * s)} ${n1(-8.4 * s)} ${n1(4 * s)} ${n1(-7 * s)}C${n1(7 * s)} ${n1(-5 * s)} ${n1(6 * s)} ${n1(-1 * s)} 0 ${n1(4 * s)}Z`;

const check = (x, y, s = 1, color = C.green) =>
  `<path d="M${n1(x - 4 * s)} ${n1(y)}l${n1(3 * s)} ${n1(3 * s)}l${n1(5.5 * s)} ${n1(-6.5 * s)}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

/* InspyreX: a feed of hiring stories scrolling by, and cheers floating up. */
export function feed(t, col) {
  const story = (k) => {
    const c = NEON[k % 3 === 0 ? 0 : k % 3 === 1 ? 3 : 2];
    const y = 10 + k * 46;
    const a = [0.72, 0.5, 0.62][k % 3];
    const b = [0.78, 0.92, 0.6][k % 3];
    return `<g><rect x="12" y="${y}" width="246" height="38" rx="10" fill="${C.hair}" fill-opacity=".05" stroke="${C.hair}" stroke-opacity=".12" stroke-width="1.2"/>
<circle cx="31" cy="${y + 19}" r="9" fill="${c}" fill-opacity=".85"/><circle cx="31" cy="${y + 19}" r="4" fill="${core(c, 0.4)}"/>
<rect x="48" y="${y + 10}" width="${n1(96 * a)}" height="6" rx="3" fill="${C.text2}" fill-opacity=".7"/>
<rect x="48" y="${y + 23}" width="${n1(150 * b)}" height="5" rx="2.5" fill="${C.text3}" fill-opacity=".4"/>
<rect x="${48 + n1(96 * a) * 1 + 8}" y="${y + 9}" width="34" height="8" rx="4" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-opacity=".6" stroke-width="1"/>
<path transform="translate(240 ${y + 20})" d="${heart(0.9)}" fill="${C.pink}" fill-opacity="${k % 2 ? 0.9 : 0.35}"/></g>`;
  };
  const stories = Array.from({ length: 6 }, (_, k) => story(k)).join('');
  const floaters = [0, 1, 2, 3, 4]
    .map((k) => `<g class="up u${k % 2}" style="animation-delay:${(k * 0.62).toFixed(2)}s"><path transform="translate(${336 + (k % 3) * 6 - 6} 46)" d="${heart(0.8)}" fill="${[C.pink, C.red, C.pink, C.amber, C.pink][k]}"/></g>`)
    .join('');
  const body = `<g class="scroll">${stories}</g>
<rect x="270" y="0" width="138" height="132" fill="url(#fade)"/>
${floaters}
<circle cx="339" cy="64" r="34" fill="url(#hp)"/>
<circle cx="339" cy="64" r="23" fill="#ffffff" stroke="${C.pink}" stroke-opacity=".6" stroke-width="1.4"/>
<g class="beat"><path transform="translate(339 66)" d="${heart(1.5)}" fill="${C.pink}"/></g>
${t.text('cheer', { x: 339, y: 112, anchor: 'middle', font: 'mono', weight: 500, size: 10, spacing: 1.4, attrs: `fill="${C.text3}"` })}`;
  const css = `
.scroll{animation:scroll 9s linear infinite}
@keyframes scroll{to{transform:translateY(-138px)}}
.beat{animation:beat 1.24s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes beat{0%,60%,100%{transform:scale(1)}12%{transform:scale(1.22)}26%{transform:scale(.96)}}
.up{opacity:0;animation:up0 3.1s ease-out infinite}
.u1{animation-name:up1}
@keyframes up0{0%{opacity:0;transform:translate(0,10px) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(-16px,-46px) scale(1.1)}}
@keyframes up1{0%{opacity:0;transform:translate(0,10px) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(18px,-44px) scale(1.1)}}`;
  const defs = `<linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${C.well}" stop-opacity="0"/><stop offset=".25" stop-color="${C.well}" stop-opacity=".9"/><stop offset="1" stop-color="${C.well}"/></linearGradient>${halo('hp', C.pink)}`;
  return { body, css, defs };
}

/* MCP gateway: three MCP servers, one gateway, three clients; calls flowing through. */
export function gateway(t, col) {
  const ys = [26, 66, 106];
  const servers = ['woocommerce', 'utilities', 'notes'];
  const clients = ['Claude Code', 'Cursor', 'Inspector'];
  const node = (x, y, w, label, c, mono = true) =>
    `<rect x="${x}" y="${y - 12}" width="${w}" height="24" rx="12" fill="#ffffff" stroke="${c}" stroke-opacity=".55" stroke-width="1.2"/>
<circle cx="${x + 12}" cy="${y}" r="3" fill="${core(c, 0.5)}"/>${t.text(label, { x: x + 21, y: y + 3.6, font: mono ? 'mono' : 'sans', weight: 500, size: 10, attrs: `fill="${C.text2}"` })}`;
  const inPath = (y) => `M104 ${y}C134 ${y} 134 66 162 66`;
  const outPath = (y) => `M246 66C276 66 276 ${y} 304 ${y}`;
  const links = ys.map((y) => `<path d="${inPath(y)}"/><path d="${outPath(y)}"/>`).join('');
  const packet = (d, c, dur, begin, rev) =>
    `<g><circle r="7" fill="url(#h${NEON.indexOf(c)})"/><circle r="2.2" fill="${core(c, 0.35)}"/><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${d}"${rev ? ' keyPoints="1;0" keyTimes="0;1"' : ''} calcMode="linear"/></g>`;
  const packets = ys
    .map((y, i) => packet(inPath(y), NEON[i], 2.4, -(i * 0.8), true) + packet(inPath(y), NEON[i], 2.4, -(i * 0.8) - 1.2, false) + packet(outPath(y), NEON[(i + 1) % 4], 2.4, -(i * 0.8) - 0.6, false))
    .join('');
  const body = `<g stroke="${C.lilac}" stroke-opacity=".5" stroke-width="1.2" fill="none">${links}</g>
${packets}
${ys.map((y, i) => node(6, y, 98, servers[i], NEON[i])).join('')}
${ys.map((y, i) => node(304, y, 98, clients[i], NEON[(i + 1) % 4], false)).join('')}
<g class="ping"><rect x="162" y="44" width="84" height="44" rx="14" fill="none" stroke="${col}" stroke-width="1.4"/></g>
<rect x="162" y="44" width="84" height="44" rx="14" fill="#ffffff" stroke="${col}" stroke-opacity=".9" stroke-width="1.4"/>
<rect x="162" y="44" width="84" height="44" rx="14" fill="url(#glass)"/>
${t.text('gateway', { x: 204, y: 63, anchor: 'middle', weight: 600, size: 12, attrs: `fill="${C.text}"` })}
${t.text('/mcp', { x: 204, y: 78, anchor: 'middle', font: 'mono', weight: 500, size: 10, attrs: `fill="${core(col, 0.6)}"` })}
${t.text('ONE ENDPOINT · ONE AUDIT LOG', { x: 204, y: 126, anchor: 'middle', font: 'mono', weight: 500, size: 9, spacing: 1.2, attrs: `fill="${C.text3}"` })}`;
  const css = `
.ping{animation:ping 1.2s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes ping{from{opacity:.8;transform:scale(1)}to{opacity:0;transform:scale(1.28,1.5)}}`;
  const defs = NEON.map((c, i) => halo(`h${i}`, c)).join('');
  return { body, css, defs };
}

/* Low-latency market maker: a live order book, and three pinned threads joined by queues. */
export function engine(t, col) {
  const r = rng(7);
  const rows = [];
  for (let i = 0; i < 5; i++) {
    const y = 12 + i * 10;
    rows.push({ y, w: 40 + r() * 70, c: C.red, d: 1.4 + r() * 1.8 });
  }
  for (let i = 0; i < 5; i++) {
    const y = 76 + i * 10;
    rows.push({ y, w: 40 + r() * 70, c: C.green, d: 1.4 + r() * 1.8 });
  }
  const book = rows
    .map((b, i) => `<g class="lvl" style="animation-duration:${b.d.toFixed(2)}s;animation-delay:${(-r() * 2).toFixed(2)}s"><rect x="${n1(126 - b.w)}" y="${b.y}" width="${n1(b.w)}" height="7" rx="2" fill="${b.c}" fill-opacity=".55"/></g><rect x="128" y="${b.y}" width="2" height="7" fill="${core(b.c, 0.5)}"/>`)
    .join('');
  const nodes = [
    ['market data', 160],
    ['engine', 254],
    ['gateway', 348],
  ];
  const nodeW = 56;
  const pipe = nodes
    .map(([label, x], i) => `<rect x="${x - nodeW / 2}" y="50" width="${nodeW}" height="30" rx="9" fill="#ffffff" stroke="${NEON[i]}" stroke-opacity=".7" stroke-width="1.2"/>${t.text(label, { x, y: 69, anchor: 'middle', weight: 600, size: label.length > 8 ? 9 : 10.5, attrs: `fill="${C.text}"` })}${t.text(`core ${i + 1}`, { x, y: 96, anchor: 'middle', font: 'mono', weight: 500, size: 9, attrs: `fill="${C.text3}"` })}`)
    .join('');
  // A ring buffer between each pair of threads: slots that light up in turn.
  const queue = (x0) =>
    Array.from({ length: 5 }, (_, k) => `<rect class="slot" style="animation-delay:${(k * 0.14).toFixed(2)}s" x="${x0 + k * 7}" y="61" width="5" height="9" rx="1.5" fill="${col}"/>`).join('');
  const body = `<rect x="140" y="10" width="1.2" height="112" fill="${C.hair}" fill-opacity=".1"/>
${book}
<path d="M14 66.5H128" stroke="${C.text3}" stroke-opacity=".5" stroke-width="1.2" stroke-dasharray="3 3"/>
${t.text('SPREAD', { x: 14, y: 63, font: 'mono', weight: 500, size: 8.5, spacing: 1, attrs: `fill="${C.text3}"` })}
${queue(190)}${queue(284)}
${pipe}
${t.text('LOCK-FREE SPSC QUEUES', { x: 254, y: 32, anchor: 'middle', font: 'mono', weight: 500, size: 9, spacing: 1.2, attrs: `fill="${C.text3}"` })}
${t.text('0 locks · 0 allocations on the hot path', { x: 254, y: 120, anchor: 'middle', font: 'mono', weight: 500, size: 9.5, attrs: `fill="${core(col, 0.6)}"` })}`;
  const css = `
.lvl{animation:lvl 2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:right center}
@keyframes lvl{from{transform:scaleX(1)}to{transform:scaleX(.55)}}
.slot{opacity:.2;animation:slot .7s steps(1) infinite}
@keyframes slot{0%{opacity:1}30%{opacity:.2}}`;
  return { body, css, defs: '' };
}

/* Signal Desk: a scrolling candlestick chart with entry, stop and target, and a live call. */
export function signal(t, col) {
  const N = 36;
  const step = 11.5;
  const price = (i) => {
    const a = (2 * Math.PI * i) / N;
    return 66 + 20 * Math.sin(a) + 9 * Math.sin(3 * a + 1) + 5 * Math.sin(5 * a + 2) + 3 * Math.sin(11 * a + 0.4);
  };
  const r = rng(11);
  const wick = Array.from({ length: N }, () => [2 + r() * 6, 2 + r() * 6]);
  let candles = '';
  const ma = [];
  for (let i = 0; i < 2 * N; i++) {
    const o = price(i - 1), c = price(i);
    const up = c < o; // y grows downwards: a smaller y is a higher price
    const top = Math.min(o, c), bot = Math.max(o, c);
    const [wa, wb] = wick[i % N];
    const x = 8 + i * step;
    const colr = up ? C.green : C.red;
    candles += `<path d="M${n1(x)} ${n1(top - wa)}V${n1(bot + wb)}" stroke="${colr}" stroke-opacity=".7" stroke-width="1.2"/><rect x="${n1(x - 3)}" y="${n1(top)}" width="6" height="${n1(Math.max(1.4, bot - top))}" rx="1" fill="${colr}" fill-opacity="${up ? 0.85 : 0.7}"/>`;
    const avg = [0, 1, 2, 3, 4].reduce((s, k) => s + price(i - k), 0) / 5;
    ma.push(`${n1(x)} ${n1(avg)}`);
  }
  const level = (y, c, label) =>
    `<path d="M0 ${y}H${SW}" stroke="${c}" stroke-opacity=".75" stroke-width="1.2" stroke-dasharray="5 4"/><rect x="${SW - 52}" y="${y - 8}" width="46" height="16" rx="8" fill="${C.well}" stroke="${c}" stroke-opacity=".8" stroke-width="1.2"/>${t.text(label, { x: SW - 29, y: y + 3.4, anchor: 'middle', font: 'mono', weight: 600, size: 9, attrs: `fill="${core(c, 0.55)}"` })}`;
  const pillW = t.width('STRONG BUY', { weight: 700, size: 10.5, spacing: 0.6 }) + 30;
  const body = `<g class="tape">${candles}<path d="M${ma.join('L')}" stroke="${C.amber}" stroke-width="1.6" fill="none" stroke-linejoin="round"/></g>
${level(30, C.green, 'T1')}${level(62, C.blue, 'ENTRY')}${level(100, C.red, 'SL')}
<rect x="10" y="10" width="${n1(pillW)}" height="22" rx="11" fill="${C.well}" stroke="${C.green}" stroke-width="1.3"/><rect x="10" y="10" width="${n1(pillW)}" height="22" rx="11" fill="${C.green}" fill-opacity=".16"/>
<circle class="blink" cx="22" cy="21" r="3.2" fill="${C.green}"/>
${t.text('STRONG BUY', { x: 31, y: 25, weight: 700, size: 10.5, spacing: 0.6, attrs: `fill="${core(C.green, 0.45)}"` })}`;
  const css = `
.tape{animation:tape 16s linear infinite}
@keyframes tape{to{transform:translateX(-${n1(N * step)}px)}}
.blink{animation:blink 1.2s ease-in-out infinite}
@keyframes blink{50%{opacity:.25}}`;
  return { body, css, defs: '' };
}

/* NoterAI: you ask, the agent calls its tools, the notes change; and a voice meter. */
export function agent(t, col) {
  const ask = 'move my standup notes to Friday';
  const askW = t.width(ask, { weight: 500, size: 11 }) + 22;
  const tool = 'update_note ×3';
  const toolW = t.width(tool, { font: 'mono', weight: 500, size: 10 }) + 40;
  const done = 'Moved 3 notes to Friday';
  const doneW = t.width(done, { weight: 500, size: 11 }) + 40;
  const right = 262;
  const bubbles = [
    `<g class="msg" style="animation-delay:0s"><rect x="${n1(right - askW)}" y="10" width="${n1(askW)}" height="26" rx="13" fill="${C.violet}"/>${t.text(ask, { x: right - askW + 11, y: 27, weight: 500, size: 11, attrs: `fill="#ffffff"` })}</g>`,
    `<g class="msg" style="animation-delay:1.1s"><rect x="12" y="48" width="${n1(toolW)}" height="26" rx="13" fill="#ffffff" stroke="${C.green}" stroke-opacity=".6" stroke-width="1.2"/><g class="spin"><circle cx="26" cy="61" r="4.5" stroke="${C.green}" stroke-width="1.5" stroke-dasharray="20 8" fill="none"/></g>${t.text(tool, { x: 37, y: 64.6, font: 'mono', weight: 500, size: 10, attrs: `fill="${core(C.green, 0.5)}"` })}</g>`,
    `<g class="msg" style="animation-delay:2.2s"><rect x="12" y="86" width="${n1(doneW)}" height="26" rx="13" fill="${C.hair}" fill-opacity=".08" stroke="${C.hair}" stroke-opacity=".16" stroke-width="1.2"/>${check(27, 99, 1, C.green)}${t.text(done, { x: 38, y: 103, weight: 500, size: 11, attrs: `fill="${C.text}"` })}</g>`,
  ].join('');
  const bars = Array.from({ length: 11 }, (_, k) => {
    const h = 8 + ((k * 7) % 11) * 2.2;
    return `<g class="eq" style="animation-duration:${(0.5 + ((k * 3) % 5) * 0.11).toFixed(2)}s;animation-delay:${(-k * 0.09).toFixed(2)}s"><rect x="${306 + k * 7}" y="${n1(100 - h / 2)}" width="3.6" height="${n1(h)}" rx="1.8" fill="${k % 2 ? C.pink : col}"/></g>`;
  }).join('');
  const body = `${bubbles}
<circle cx="341" cy="48" r="30" fill="url(#mh)"/>
<circle cx="341" cy="48" r="20" fill="#ffffff" stroke="${col}" stroke-opacity=".8" stroke-width="1.4"/>
<path d="M337 41a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0Z M332.5 47a8.5 8.5 0 0 0 17 0 M341 55.5V60" stroke="${core(col, 0.5)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
${bars}`;
  const css = `
.msg{animation:msg 9s ease-out infinite both}
@keyframes msg{0%{opacity:0;transform:translateY(8px)}6%,86%{opacity:1;transform:none}94%,100%{opacity:0;transform:none}}
.spin{animation:spin 1s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes spin{to{transform:rotate(360deg)}}
.eq{animation:eq .6s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes eq{from{transform:scaleY(.35)}to{transform:scaleY(1.15)}}`;
  return { body, css, defs: halo('mh', col) };
}

/* Drone swarm: 17 drones fly a V, a ring and a wave; one fails, and the rest re-plan. */
export function swarm(t, col) {
  const cx = 204, cy = 70, n = 17;
  const V = Array.from({ length: n }, (_, i) => {
    if (i === 0) return [0, -34];
    const k = Math.ceil(i / 2), side = i % 2 ? -1 : 1;
    return [side * k * 14, -34 + k * 8.4];
  });
  const ring = Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return [Math.cos(a) * 48, Math.sin(a) * 40];
  });
  const wave = Array.from({ length: n }, (_, i) => [-128 + i * 16, Math.sin(i * 0.78) * 22]);
  // Drone 16 fails; the other 16 close up into a 4 x 4 grid and it sinks to the ground.
  const grid = Array.from({ length: n }, (_, i) => (i === 16 ? [132, 52] : [-36 + (i % 4) * 24, -36 + Math.floor(i / 4) * 22]));
  const forms = [V, ring, wave, grid];
  const keyTimes = '0;.14;.25;.39;.5;.64;.75;.9;1';
  const ease = Array(8).fill('.45 0 .2 1').join(';');
  const drones = Array.from({ length: n }, (_, i) => {
    const seq = [0, 0, 1, 1, 2, 2, 3, 3, 0].map((f) => `${n1(cx + forms[f][i][0])} ${n1(cy + forms[f][i][1])}`).join(';');
    const failed = i === 16;
    const colorAnim = failed
      ? `<animate attributeName="fill" values="${core(col, 0.4)};${core(col, 0.4)};${C.red};${C.red};${core(col, 0.4)}" keyTimes="0;.62;.66;.96;1" dur="16s" repeatCount="indefinite"/>`
      : '';
    return `<g><circle r="8" fill="url(#dh)"${failed ? '><animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;.62;.66;.96;1" dur="16s" repeatCount="indefinite"/></circle>' : '/>'}${failed ? `<circle r="8" fill="url(#rh)" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.62;.66;.96;1" dur="16s" repeatCount="indefinite"/></circle>` : ''}<circle r="2.4" fill="${core(col, 0.4)}">${colorAnim}</circle><animateTransform attributeName="transform" type="translate" dur="16s" repeatCount="indefinite" calcMode="spline" keyTimes="${keyTimes}" keySplines="${ease}" values="${seq}"/></g>`;
  }).join('');
  const names = ['V FORMATION', 'RING', 'WAVE', 'DRONE LOST · RE-PLAN'];
  const labels = names
    .map((s, i) => `<g class="fl f${i}">${t.text(s, { x: 12, y: 20, font: 'mono', weight: 600, size: 9.5, spacing: 1.2, attrs: `fill="${i === 3 ? core(C.red, 0.55) : core(col, 0.55)}"` })}</g>`)
    .join('');
  // Each label shows while its formation holds (the 16 s cycle, in the same key times).
  const win = [[0, 25], [25, 50], [50, 63], [63, 100]];
  const css =
    `\n.fl{opacity:0;animation:16s linear infinite}` +
    win.map(([a, b], i) => `\n.f${i}{animation-name:fl${i}}@keyframes fl${i}{0%{opacity:0}${a > 0 ? `${a - 0.01}%{opacity:0}` : ''}${a}%{opacity:1}${b - 0.01}%{opacity:1}${b < 100 ? `${b}%{opacity:0}` : ''}100%{opacity:${b === 100 ? 1 : 0}}}`).join('') +
    `\n.f0{opacity:1}`;
  const ground = `<path d="M0 124H${SW}" stroke="${C.hair}" stroke-opacity=".12" stroke-width="1.2"/>`;
  const body = `${ground}${labels}${t.text('17 DRONES · 240 HZ', { x: SW - 12, y: 20, anchor: 'end', font: 'mono', weight: 500, size: 9.5, spacing: 1.2, attrs: `fill="${C.text3}"` })}${drones}`;
  return { body, css, defs: halo('dh', col) + halo('rh', C.red) };
}

/* CFOP solver: an isometric cube settling from scrambled to solved, stage by stage. */
export function cube(t, col) {
  const s = 15, ox = 74, oy = 68;
  const P = (x, y, z) => [ox + 0.866 * s * (x - y), oy + 0.5 * s * (x + y) - s * z + 0.25 * s];
  const face = (corner) => {
    const c = [0, 1, 2, 3].map(corner);
    // Inset each sticker towards its centre so the black plastic shows between them.
    const mx = c.reduce((a, p) => a + p[0], 0) / 4, my = c.reduce((a, p) => a + p[1], 0) / 4;
    return `M${c.map(([x, y]) => `${n1(mx + (x - mx) * 0.84)} ${n1(my + (y - my) * 0.84)}`).join('L')}Z`;
  };
  const cols = { U: '#f4f4f6', R: C.blue, F: C.red, X: C.amber, Y: '#ffd84a', Z: C.green };
  const pal = Object.values(cols);
  const r = rng(5);
  const stickers = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) stickers.push({ d: face((k) => P(i + [0, 1, 1, 0][k], j + [0, 0, 1, 1][k], 3)), home: cols.U });
  for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) stickers.push({ d: face((q) => P(3, j + [0, 1, 1, 0][q], 2 - k + [1, 1, 0, 0][q])), home: cols.R });
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) stickers.push({ d: face((q) => P(i + [0, 1, 1, 0][q], 3, 2 - k + [1, 1, 0, 0][q])), home: cols.F });
  // Five states from scrambled to solved, then a hold.
  const states = 5;
  const cubeSvg = stickers
    .map((st, n) => {
      const seq = Array.from({ length: states }, (_, k) => (r() < k / (states - 1) ? st.home : pal[Math.floor(r() * pal.length)]));
      seq[states - 1] = st.home;
      const values = [...seq, st.home].join(';');
      return `<path d="${st.d}" fill="${st.home}"><animate attributeName="fill" dur="12s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;.2;.4;.6;.8;1" values="${values}"/></path>`;
    })
    .join('');
  const outline = `<path d="M${[P(0, 0, 3), P(3, 0, 3), P(3, 3, 3), P(0, 3, 3)].map((p) => p.map(n1).join(' ')).join('L')}Z M${[P(3, 0, 3), P(3, 0, 0), P(3, 3, 0), P(0, 3, 0), P(0, 3, 3)].map((p) => p.map(n1).join(' ')).join('L')} M${P(3, 3, 3).map(n1).join(' ')}L${P(3, 3, 0).map(n1).join(' ')}" fill="#1d1a33" stroke="${C.hair}" stroke-opacity=".16" stroke-width="1.2" stroke-linejoin="round"/>`;
  const moves = ["R", "U", "R'", "U'", "F2", "L'", "D", "B2", "R'"];
  let x = 170;
  const tokens = moves.map((m) => {
    const w = t.width(m, { font: 'mono', weight: 600, size: 14 });
    const tok = { m, x, w };
    x += w + 13;
    return tok;
  });
  const ticker = tokens.map((k) => t.text(k.m, { x: k.x, y: 52, font: 'mono', weight: 600, size: 14, attrs: `fill="${C.text2}"` })).join('');
  const boxW = 30;
  const hop = tokens.map((k, i) => `${((i / tokens.length) * 100).toFixed(2)}%{transform:translateX(${n1(k.x + k.w / 2 - boxW / 2)}px)}`).join('');
  const stages = ['CROSS', 'F2L', 'OLL', 'PLL'];
  const segW = 52;
  const bar = stages
    .map((label, i) => {
      const sx = 170 + i * (segW + 6);
      return `<rect x="${sx}" y="80" width="${segW}" height="6" rx="3" fill="${C.hair}" fill-opacity=".1"/><g class="stg g${i}"><rect x="${sx}" y="80" width="${segW}" height="6" rx="3" fill="${NEON[i]}"/></g>${t.text(label, { x: sx, y: 102, font: 'mono', weight: 600, size: 9.5, spacing: 1, attrs: `fill="${C.text3}"` })}`;
    })
    .join('');
  const body = `${outline}${cubeSvg}
<g class="hl"><rect x="0" y="34" width="${boxW}" height="25" rx="7" fill="${col}" fill-opacity=".2" stroke="${col}" stroke-width="1.2"/></g>
${ticker}${bar}
${t.text('54 stickers in, exact moves out', { x: 170, y: 122, font: 'mono', weight: 500, size: 9.5, attrs: `fill="${core(col, 0.6)}"` })}`;
  // Each stage lights as the cube passes it (every 2.4 s of the 12 s cycle) and stays lit until
  // the cube is scrambled again.
  const css = `
.hl{animation:hl 6s steps(1) infinite}
@keyframes hl{${hop}100%{transform:translateX(${n1(tokens[0].x + tokens[0].w / 2 - boxW / 2)}px)}}
.stg{animation:12s linear infinite}` +
    stages.map((_, i) => `\n.g${i}{animation-name:g${i}}@keyframes g${i}{0%,${(i + 1) * 20 - 1}%{opacity:0}${(i + 1) * 20}%,95%{opacity:1}99%,100%{opacity:0}}`).join('');
  return { body, css, defs: '' };
}

/* Uncharted Survival 8: a radar picking up zombies, the AI's states, and the player's health. */
export function radar(t, col) {
  const cx = 66, cy = 66, R = 54;
  const T = 4;
  const slices = Array.from({ length: 14 }, (_, k) => {
    const a0 = (-(k + 1) * 3.2 * Math.PI) / 180, a1 = (-k * 3.2 * Math.PI) / 180;
    return `<path d="M${cx} ${cy}L${n1(cx + R * Math.cos(a0))} ${n1(cy + R * Math.sin(a0))}A${R} ${R} 0 0 1 ${n1(cx + R * Math.cos(a1))} ${n1(cy + R * Math.sin(a1))}Z" fill="${C.green}" fill-opacity="${(0.32 * (1 - k / 14)).toFixed(3)}"/>`;
  }).join('');
  const blips = [
    [32, 36],
    [118, 44],
    [200, 30],
    [290, 48],
  ]
    .map(([deg, rr]) => {
      const a = (deg * Math.PI) / 180;
      return `<g class="blip" style="animation-delay:${((deg / 360) * T).toFixed(2)}s"><circle cx="${n1(cx + rr * Math.cos(a))}" cy="${n1(cy + rr * Math.sin(a))}" r="7" fill="url(#zh)"/><circle cx="${n1(cx + rr * Math.cos(a))}" cy="${n1(cy + rr * Math.sin(a))}" r="2.4" fill="${core(C.red, 0.5)}"/></g>`;
    })
    .join('');
  const states = [
    ['GUARD', C.green],
    ['PURSUE', C.amber],
    ['ATTACK', C.red],
  ];
  const pillW = 64;
  const pills = states
    .map(([s, c], i) => {
      const x = 150 + i * (pillW + 20);
      const arrow = i < 2 ? `<path d="M${x + pillW + 6} 31l5 5l-5 5" stroke="${C.text3}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : '';
      return `<rect x="${x}" y="25" width="${pillW}" height="22" rx="11" fill="#ffffff" stroke="${C.hair}" stroke-opacity=".16" stroke-width="1.2"/><g class="st s${i}"><rect x="${x}" y="25" width="${pillW}" height="22" rx="11" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="1.3"/></g>${t.text(s, { x: x + pillW / 2, y: 39.6, anchor: 'middle', font: 'mono', weight: 600, size: 9.5, spacing: 0.8, attrs: `fill="${C.text}"` })}${arrow}`;
    })
    .join('');
  const hpW = 232;
  const body = `<g stroke="${C.green}" stroke-opacity=".28" stroke-width="1.2" fill="none"><circle cx="${cx}" cy="${cy}" r="${R}"/><circle cx="${cx}" cy="${cy}" r="${R * 0.66}"/><circle cx="${cx}" cy="${cy}" r="${R * 0.33}"/><path d="M${cx - R} ${cy}H${cx + R}M${cx} ${cy - R}V${cy + R}"/></g>
<g>${slices}<path d="M${cx} ${cy}H${cx + R}" stroke="${core(C.green, 0.5)}" stroke-width="1.6"/><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="${T}s" repeatCount="indefinite"/></g>
${blips}
<circle cx="${cx}" cy="${cy}" r="3.4" fill="${core(C.green, 0.4)}"/>
${t.text('ZOMBIE AI', { x: 150, y: 16, font: 'mono', weight: 600, size: 9.5, spacing: 1.2, attrs: `fill="${C.text3}"` })}
${pills}
${t.text('PLAYER HEALTH', { x: 150, y: 76, font: 'mono', weight: 600, size: 9.5, spacing: 1.2, attrs: `fill="${C.text3}"` })}
${t.text('120 HP · 5 per strike', { x: 150 + hpW, y: 76, anchor: 'end', font: 'mono', weight: 500, size: 9.5, attrs: `fill="${core(col, 0.6)}"` })}
<rect x="150" y="84" width="${hpW}" height="10" rx="5" fill="${C.hair}" fill-opacity=".1"/>
<g class="hp"><rect x="150" y="84" width="${hpW}" height="10" rx="5" fill="url(#hpg)"/></g>
${Array.from({ length: 11 }, (_, k) => `<rect x="${n1(150 + ((k + 1) * hpW) / 12 - 0.6)}" y="84" width="1.2" height="10" fill="${C.well}"/>`).join('')}`;
  const css = `
.blip{opacity:.85;animation:blip ${T}s linear infinite both}
@keyframes blip{0%{opacity:1}75%{opacity:.08}100%{opacity:0}}
.st{opacity:0;animation:st 6s steps(1) infinite}
.s0{opacity:1}
.s1{animation-delay:-4s}.s2{animation-delay:-2s}
@keyframes st{0%{opacity:1}33.33%{opacity:0}}
.hp{animation:hp 6s steps(8,end) infinite;transform-box:fill-box;transform-origin:left center}
@keyframes hp{from{transform:scaleX(1)}to{transform:scaleX(.33)}}`;
  const defs = `${halo('zh', C.red)}<linearGradient id="hpg" x1="0" x2="1"><stop offset="0" stop-color="${C.green}"/><stop offset="1" stop-color="${C.lime}"/></linearGradient>`;
  return { body, css, defs };
}

/* Data compression: a Huffman tree building bottom up, its codes, and the bitstream. */
export function huffman(t, col) {
  const N = {
    root: [112, 18],
    a: [56, 52],
    n1: [168, 52],
    b: [126, 84],
    n2: [210, 84],
    c: [184, 114],
    d: [236, 114],
  };
  const edges = [
    ['root', 'a', '0', 2.6],
    ['root', 'n1', '1', 2.6],
    ['n1', 'b', '0', 1.9],
    ['n1', 'n2', '1', 1.9],
    ['n2', 'c', '0', 1.2],
    ['n2', 'd', '1', 1.2],
  ];
  const node = (k, label, leaf, delay) => {
    const [x, y] = N[k];
    return `<g class="pop" style="animation-delay:${delay}s"><circle cx="${x}" cy="${y}" r="10" fill="${leaf ? '#ffffff' : col}" fill-opacity="${leaf ? 1 : 0.25}" stroke="${leaf ? core(col, 0.6) : col}" stroke-width="1.3"/>${t.text(label, { x, y: y + (leaf ? 3.8 : 3.4), anchor: 'middle', font: leaf ? 'sans' : 'mono', weight: leaf ? 700 : 600, size: leaf ? 11 : 9.5, attrs: `fill="${C.text}"` })}</g>`;
  };
  const edgeSvg = edges
    .map(([p, c, bit, delay]) => {
      const [x1, y1] = N[p], [x2, y2] = N[c];
      const mx = (x1 + x2) / 2 + (x2 < x1 ? -7 : 7), my = (y1 + y2) / 2 - 1;
      return `<g class="pop" style="animation-delay:${delay}s"><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${C.lilac}" stroke-opacity=".5" stroke-width="1.3"/>${t.text(bit, { x: mx, y: my, anchor: 'middle', font: 'mono', weight: 600, size: 9.5, attrs: `fill="${core(col, 0.55)}"` })}</g>`;
    })
    .join('');
  const nodes = [
    node('a', 'A', true, 0.2),
    node('b', 'B', true, 0.35),
    node('c', 'C', true, 0.5),
    node('d', 'D', true, 0.65),
    node('n2', '2', false, 1.2),
    node('n1', '4', false, 1.9),
    node('root', '9', false, 2.6),
  ].join('');
  const codes = [
    ['A', '0'],
    ['B', '10'],
    ['C', '110'],
    ['D', '111'],
  ]
    .map(([ch, code], i) => `<g class="pop" style="animation-delay:${(3.2 + i * 0.25).toFixed(2)}s">${t.text(ch, { x: 286, y: 22 + i * 18, font: 'mono', weight: 700, size: 11, attrs: `fill="${C.text}"` })}${t.text(code, { x: 306, y: 22 + i * 18, font: 'mono', weight: 500, size: 11, attrs: `fill="${core(col, 0.55)}"` })}</g>`)
    .join('');
  const bits = '0100110011101011000110111010011100101101';
  const bitW = t.width(bits, { font: 'mono', weight: 500, size: 10.5 });
  const stream = `<g class="bits">${t.text(bits + bits, { x: 278, y: 114, font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text3}"` })}</g>`;
  const body = `<path d="M268 8V124" stroke="${C.hair}" stroke-opacity=".1" stroke-width="1.2"/>
${t.text('CODES', { x: 344, y: 22, font: 'mono', weight: 600, size: 9, spacing: 1.2, attrs: `fill="${C.text3}"` })}
${edgeSvg}${nodes}${codes}
<g clip-path="url(#bitClip)">${stream}</g>
${t.text('HUFFMAN · RLE · LZ77', { x: 278, y: 96, font: 'mono', weight: 600, size: 9, spacing: 1, attrs: `fill="${C.text3}"` })}`;
  const css = `
.pop{animation:pop 9s cubic-bezier(.2,.8,.2,1) infinite both;transform-box:fill-box;transform-origin:center}
@keyframes pop{0%{opacity:0;transform:scale(.6)}5%,86%{opacity:1;transform:none}94%,100%{opacity:0;transform:none}}
.bits{animation:bits 10s linear infinite}
@keyframes bits{to{transform:translateX(-${n1(bitW)}px)}}`;
  const defs = `<clipPath id="bitClip"><rect x="276" y="100" width="128" height="20"/></clipPath>`;
  return { body, css, defs };
}

/* Every repository: a contribution-style grid that keeps lighting up. */
export function repos(t, col) {
  const r = rng(23);
  let cells = '';
  const cols = 26, rows = 7, size = 11, gap = 4;
  const x0 = (SW - cols * (size + gap) + gap) / 2, y0 = (SH - rows * (size + gap) + gap) / 2;
  for (let c = 0; c < cols; c++)
    for (let w = 0; w < rows; w++) {
      const v = r();
      const lvl = v < 0.45 ? 0.07 : v < 0.7 ? 0.25 : v < 0.88 ? 0.5 : 0.85;
      const x = x0 + c * (size + gap), y = y0 + w * (size + gap);
      const tw = r() < 0.16;
      cells += tw
        ? `<rect class="tw" style="animation-delay:${(-r() * 5).toFixed(2)}s" x="${n1(x)}" y="${n1(y)}" width="${size}" height="${size}" rx="2.5" fill="${NEON[Math.floor(r() * 4)]}"/>`
        : `<rect x="${n1(x)}" y="${n1(y)}" width="${size}" height="${size}" rx="2.5" fill="${col}" fill-opacity="${lvl}"/>`;
    }
  const body = `${cells}
<circle cx="${SW / 2}" cy="${SH / 2}" r="34" fill="url(#rh2)"/>
<circle cx="${SW / 2}" cy="${SH / 2}" r="24" fill="#ffffff" stroke="${col}" stroke-width="1.4"/>
<g class="nudge"><path d="M${SW / 2 - 9} ${SH / 2}H${SW / 2 + 9}M${SW / 2 + 2} ${SH / 2 - 7}l7 7l-7 7" stroke="${core(col, 0.45)}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const css = `
.tw{opacity:.1;animation:tw 5s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.08}50%{opacity:.95}}
.nudge{animation:nudge 1.6s ease-in-out infinite}
@keyframes nudge{50%{transform:translateX(3px)}}`;
  return { body, css, defs: halo('rh2', col) };
}
