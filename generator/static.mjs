// Draws the fixed pictures of the profile README into ../assets: the header, the link
// buttons, the section labels, the about console, the project cards, the stack and the
// footer. Run it again after changing the design or the content below; the live pictures
// (ratings and activity) come from live.mjs.

import { C, NEON, core, svg, save, stage, panel, tube, n1 } from './lib/kit.mjs';
import { Type } from './lib/text.mjs';
import * as scenes from './lib/scenes.mjs';

const OUT = new URL('../assets/', import.meta.url);
const out = (name, content) => {
  const bytes = save(new URL(name, OUT).pathname.replace(/^\/([A-Za-z]:)/, '$1'), content);
  console.log(`${name.padEnd(30)} ${(bytes / 1024).toFixed(1)} KB`);
};

/* ------------------------------------------------------------------ Header */
// A Möbius band of ribs, worked out in 3D and drawn flat, with four coloured lights running
// round it: the neon of the portfolio, moving.
function band({ cx, cy, maxW, maxH, R = 100, L = 60, ribs = 240, twist = 0.5, tilt = 1.2, turn = -0.5, f = 620, period = 10 }) {
  const ca = Math.cos(tilt), sa = Math.sin(tilt), cb = Math.cos(turn), sb = Math.sin(turn);
  const project = ([x, y, z]) => {
    const y1 = y * ca - z * sa, z1 = y * sa + z * ca;
    const x2 = x * cb + z1 * sb, z2 = -x * sb + z1 * cb;
    const k = f / (f + z2);
    return [x2 * k, y1 * k, z2];
  };
  const raw = [];
  for (let i = 0; i < ribs; i++) {
    const u = (i / ribs) * Math.PI * 2, phi = u * twist;
    const p = [R * Math.cos(u), 0, R * Math.sin(u)];
    const d = [Math.cos(phi) * Math.cos(u), Math.sin(phi), Math.cos(phi) * Math.sin(u)];
    raw.push([project(p.map((v, k) => v + d[k] * L)), project(p.map((v, k) => v - d[k] * L))]);
  }
  // Fit the drawing into its box.
  const xs = raw.flatMap(([a, b]) => [a[0], b[0]]), ys = raw.flatMap(([a, b]) => [a[1], b[1]]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min(maxW / (x1 - x0), maxH / (y1 - y0));
  const map = ([x, y, z]) => [cx + (x - (x0 + x1) / 2) * s, cy + (y - (y0 + y1) / 2) * s, z];
  const ribsOut = raw.map(([a, b], i) => {
    const A = map(a), B = map(b);
    const depth = (a[2] + b[2]) / 2;
    const op = Math.max(0.14, Math.min(0.82, 0.42 - depth / 210));
    return { depth, s: `<line class="rb" style="animation-delay:${(-(i / ribs) * period).toFixed(2)}s" x1="${n1(A[0])}" y1="${n1(A[1])}" x2="${n1(B[0])}" y2="${n1(B[1])}" stroke-opacity="${op.toFixed(2)}"/>` };
  });
  ribsOut.sort((p, q) => q.depth - p.depth);
  // A half-twisted band has a single edge: one side runs into the other.
  const edge = [...raw.map(([a]) => map(a)), ...raw.map(([, b]) => map(b))];
  const edgeD = `M${edge.map((p) => `${n1(p[0])} ${n1(p[1])}`).join('L')}Z`;
  const base = '#8576ee';
  const lit = NEON.map((c) => core(c, 0.78));
  const css = `
.rb{animation:lap ${period}s linear infinite}
@keyframes lap{0%{stroke:${base}}1.5%{stroke:${lit[0]}}15%,25%{stroke:${base}}26.5%{stroke:${lit[1]}}40%,50%{stroke:${base}}51.5%{stroke:${lit[2]}}65%,75%{stroke:${base}}76.5%{stroke:${lit[3]}}90%,100%{stroke:${base}}}`;
  const svgOut = `<g stroke="${base}" stroke-width="1.2" stroke-linecap="round">${ribsOut.map((r) => r.s).join('')}</g><path d="${edgeD}" stroke="${C.lilac}" stroke-opacity=".3" stroke-width="1.2" fill="none"/>`;
  return { svg: svgOut, css };
}

function header() {
  const W = 880, H = 300;
  const t = new Type('h');
  const left = 52;
  const roles = [
    ['I build low-latency C++20 engines', C.blue],
    ['I ship full-stack TypeScript platforms', C.red],
    ['I wire LLM agents into real tools', C.green],
    ['I compete on Codeforces, LeetCode and CodeChef', C.pink],
  ];
  const ring = band({ cx: 694, cy: 150, maxW: 300, maxH: 236 });
  const nameA = t.text('Ashwini', { x: left, y: 122, font: 'display', weight: 700, size: 56, spacing: -1.2, attrs: `fill="${C.text}"` });
  const nameB = t.text('Anand', { x: left, y: 184, font: 'display', weight: 300, size: 56, spacing: -1, attrs: 'fill="#fff"' });
  const label = t.text('SOFTWARE ENGINEER  ·  IIT ROORKEE', { x: left + 2, y: 58, font: 'mono', weight: 500, size: 12, spacing: 2.6, attrs: `fill="${C.text3}"` });
  const roleLines = roles
    .map(([s, color], i) => `<g class="role r${i}" style="animation-delay:${i * 3}s"><circle cx="${left + 5}" cy="231" r="4" fill="${core(color, 0.5)}" stroke="${color}" stroke-width="1.5"/>${t.text(s, { x: left + 20, y: 237, size: 18, weight: 500, attrs: `fill="${C.text}"` })}</g>`)
    .join('');
  const seg = [0, 1, 2, 3].map((i) => {
    const x0 = left + 2 + i * 82;
    return `<g class="seg" style="animation-delay:${0.25 + i * 0.14}s">${tube(`M${x0} 206H${x0 + 70}`, NEON[i], { width: 3.2 })}</g>`;
  });
  const chipText = 'Open to full-stack and systems roles';
  const chipW = t.width(chipText, { size: 13, weight: 500 }) + 44;
  const chip = `<g transform="translate(${left} 256)">${panel(0, 0, chipW, 28, { r: 14, fill: '#ffffff' })}<circle class="pulse" cx="16" cy="14" r="4" fill="${C.green}"/><circle cx="16" cy="14" r="4" fill="${core(C.green, 0.5)}"/>${t.text(chipText, { x: 30, y: 18.5, size: 13, weight: 500, attrs: `fill="${C.text}"` })}</g>`;

  const css = `
.float{animation:float 7s ease-in-out infinite alternate}
@keyframes float{from{transform:translateY(-4px)}to{transform:translateY(4px)}}
.role{opacity:0;animation:role 12s linear infinite both}
.role.r0{opacity:1}
@keyframes role{0%{opacity:0;transform:translateY(8px)}3%{opacity:1;transform:none}22%{opacity:1;transform:none}25%{opacity:0;transform:translateY(-8px)}100%{opacity:0;transform:translateY(-8px)}}
.seg{animation:grow .7s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:left center}
@keyframes grow{from{transform:scaleX(0);opacity:0}}
.pulse{animation:pulse 2s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes pulse{from{transform:scale(1);opacity:.9}to{transform:scale(3.2);opacity:0}}
.rise{animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}${ring.css}`;
  const defs = `<linearGradient id="nameB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.lilac}"/><stop offset=".55" stop-color="${C.pink}"/><stop offset="1" stop-color="${C.amber}"/></linearGradient>
<mask id="nameMask">${nameB}</mask>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1" fill="${C.hair}" fill-opacity=".16"/></pattern>
<radialGradient id="dotFade" cx=".79" cy=".5" r=".42"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
<mask id="dotMask"><rect width="${W}" height="${H}" fill="url(#dotFade)"/></mask>
<radialGradient id="bandGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8b7cf6" stop-opacity=".16"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></radialGradient>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="24"/></clipPath>`;
  const body = `<g clip-path="url(#frame)">${stage(W, H, 24)}
<rect width="${W}" height="${H}" fill="url(#dots)" mask="url(#dotMask)"/>
<ellipse cx="694" cy="150" rx="190" ry="130" fill="url(#bandGlow)"/>
<g class="float">${ring.svg}</g>
<rect x="${left - 4}" y="130" width="300" height="66" fill="url(#nameB)" mask="url(#nameMask)"/>
<g class="rise">${label}${nameA}</g>
${seg.join('')}
${roleLines}
${chip}
${panel(0.5, 0.5, W - 1, H - 1, { r: 24, fill: 'none' })}
</g>`;
  return svg({
    w: W,
    h: H,
    title: 'Ashwini Anand, software engineer, IIT Roorkee',
    desc: 'I build low-latency C++20 engines, ship full-stack TypeScript platforms, wire LLM agents into real tools, and compete on Codeforces, LeetCode and CodeChef. Open to full-stack and systems roles.',
    css,
    defs,
    body,
    type: t,
  });
}

/* ------------------------------------------------------------- Link buttons */
// Line icons on a 24-unit grid, drawn as neon strokes.
const ICONS = {
  globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M3.5 9h17 M3.5 15h17 M12 3c-3.2 3.4-3.2 14.6 0 18 M12 3c3.2 3.4 3.2 14.6 0 18',
  doc: 'M7 3h7l4 4v14H7Z M14 3v4h4 M10 12h5 M10 16h5',
  case: 'M4 8h16v11H4Z M9 8V5.5h6V8 M4 13h16 M11 13v2h2v-2',
  mail: 'M3.5 6h17v12h-17Z M4 7l8 6l8-6',
  pen: 'M5 19l1-4L16 5l3 3L9 18Z M14 7l3 3',
  grid: 'M4 4h6v6H4Z M14 4h6v6h-6Z M4 14h6v6H4Z M14 14h6v6h-6Z',
  camera: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z M16.6 7.4h.01',
};
const LINKS = [
  { file: 'portfolio', label: 'Portfolio', icon: 'globe', color: C.blue },
  { file: 'resume', label: 'Résumé', icon: 'doc', color: C.red },
  { file: 'linkedin', label: 'LinkedIn', icon: 'case', color: C.green },
  { file: 'email', label: 'Email', icon: 'mail', color: C.pink },
  { file: 'codolio', label: 'Codolio', icon: 'grid', color: C.blue },
  { file: 'devto', label: 'dev.to', icon: 'pen', color: C.red },
  { file: 'instagram', label: 'Instagram', icon: 'camera', color: C.pink },
];

function button({ label, icon, color }, i) {
  const t = new Type('b');
  const H = 44;
  const tw = t.width(label, { size: 14, weight: 600 });
  const W = Math.round(18 + 20 + 10 + tw + 12 + 10 + 18);
  const css = `
.sheen{animation:sheen 7s ease-in-out infinite;animation-delay:${(i * 0.45).toFixed(2)}s}
@keyframes sheen{0%{transform:translateX(0)}22%,100%{transform:translateX(${W + 120}px)}}`;
  const defs = `<clipPath id="pc"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${H / 2 - 1}"/></clipPath>
<linearGradient id="sh" x1="0" x2="1"><stop offset="0" stop-color="#8b7cf6" stop-opacity="0"/><stop offset=".5" stop-color="#8b7cf6" stop-opacity=".16"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></linearGradient>`;
  const ax = W - 18 - 10;
  const body = `${panel(0.5, 0.5, W - 1, H - 1, { r: H / 2 - 0.5, fill: '#ffffff', shadow: false })}
<g clip-path="url(#pc)"><g class="sheen"><rect x="-70" y="-10" width="46" height="${H + 20}" fill="url(#sh)" transform="skewX(-18)"/></g></g>
<g transform="translate(16 10)"><path d="${ICONS[icon]}" stroke="${core(color)}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
${t.text(label, { x: 48, y: 27, size: 14, weight: 600, attrs: `fill="${C.text}"` })}
<path d="M${ax} ${H / 2 + 4}l7-7 M${ax + 2} ${H / 2 - 3}h5v5" stroke="${C.text3}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg({ w: W, h: H, title: label, css, defs, body, type: t });
}

/* ----------------------------------------------------------- Section labels */
const SECTIONS = [
  { file: 'about', n: '01', title: 'About', note: 'whoami', color: C.blue },
  { file: 'projects', n: '02', title: 'Selected work', note: 'click a card for its repo', color: C.red },
  { file: 'telemetry', n: '03', title: 'Telemetry', note: '', color: C.green },
  { file: 'stack', n: '04', title: 'Stack', note: 'what I build with', color: C.pink },
  { file: 'activity', n: '05', title: 'Active days coding', note: 'live · GitHub + Codeforces + LeetCode + CodeChef', color: C.blue },
];

function section({ n, title, note, color }, i) {
  const t = new Type('s');
  const W = 880, H = 64;
  const tw = t.width(title, { font: 'display', weight: 600, size: 21, spacing: -0.2 });
  const nw = note ? t.width(note, { font: 'mono', weight: 500, size: 11.5, spacing: 0.4 }) + 22 : 0;
  const lx0 = 86 + tw + 22, lx1 = note ? W - 28 - nw : W - 34;
  const line = `M${n1(lx0)} 32H${n1(lx1)}`;
  const css = `
.spark{animation:spark 5s cubic-bezier(.45,0,.2,1) infinite;animation-delay:${(i * 0.7).toFixed(1)}s}
@keyframes spark{0%{stroke-dashoffset:0;opacity:0}8%{opacity:1}60%{opacity:1}70%,100%{stroke-dashoffset:-112;opacity:0}}
.draw{animation:draw 1.1s cubic-bezier(.2,.8,.2,1) both;animation-delay:.2s}
@keyframes draw{from{stroke-dashoffset:100}}`;
  const body = `${stage(W, H, 18)}
<rect x="22" y="18" width="48" height="28" rx="9" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="1.3"/>
${t.text(n, { x: 46, y: 36.5, anchor: 'middle', font: 'mono', weight: 700, size: 13, spacing: 0.6, attrs: `fill="${core(color, 0.5)}"` })}
${t.text(title, { x: 86, y: 40, font: 'display', weight: 600, size: 21, spacing: -0.2, attrs: `fill="${C.text}"` })}
<path class="draw" d="${line}" pathLength="100" stroke-dasharray="100 100" stroke="${color}" stroke-opacity=".45" stroke-width="1.4"/>
<g fill="none" stroke-linecap="round"><path class="spark" d="${line}" pathLength="100" stroke-dasharray="12 100" stroke="${color}" stroke-width="3.2" filter="url(#glow)"/><path class="spark" d="${line}" pathLength="100" stroke-dasharray="12 100" stroke="${core(color, 0.3)}" stroke-width="1.4"/></g>
<circle cx="${n1(lx1)}" cy="32" r="3" fill="${core(color, 0.5)}"/>
${note ? t.text(note, { x: W - 28, y: 36, anchor: 'end', font: 'mono', weight: 500, size: 11.5, spacing: 0.4, attrs: `fill="${C.text3}"` }) : ''}
${panel(0.5, 0.5, W - 1, H - 1, { r: 18, fill: 'none' })}`;
  return svg({ w: W, h: H, title: `${n} ${title}`, css, body, type: t });
}

/* ------------------------------------------------------------ About console */
function about() {
  const t = new Type('a');
  const W = 880;
  const lh = 25;
  const x0 = 44;
  const size = 13.5;
  const mono = (s, x, y, fill, weight = 500) => t.text(s, { x, y, font: 'mono', weight, size, attrs: `fill="${fill}"` });
  const cw = t.width('M', { font: 'mono', weight: 500, size });
  // A command is typed out; its output lines appear when it finishes.
  const script = [
    ['cmd', 'whoami'],
    ['out', [['Ashwini Anand', C.text, 700], ['  ·  B.Tech, Electrical Engineering  ·  IIT Roorkee, 2022–2026', C.text2]]],
    ['cmd', 'cat experience.log'],
    ['out', [['Dec 2025 – Jan 2026', C.amber], ['  Software Developer Intern @ Predulive Labs', C.text]]],
    ['out', [['                     onboarding flows and dashboards in React + Tailwind CSS', C.text2]]],
    ['out', [['                     for a job platform; Dockerfiles for consistent deploys', C.text2]]],
    ['cmd', 'ls ./shipped ./open-source'],
    ['out', [['inspyrex.com', C.blue, 700], ['          live social platform, 100+ registered users', C.text2]]],
    ['out', [['r-huijts/strava-mcp', C.pink, 700], ['   2 merged pull requests', C.text2]]],
    ['cmd', 'echo $NEXT'],
    ['out', [['full-stack and systems roles  ·  learning advanced backend and system design', C.green]]],
  ];
  let y = 76;
  let time = 0.5;
  const charT = 0.045;
  const lines = [];
  const keyframes = [];
  const prompt = (yy) => `<path d="M${x0} ${yy - 9}l5 4.5l-5 4.5" stroke="${C.green}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${mono('~', x0 + 14, yy, C.blue, 600)}`;
  const cmdX = x0 + 14 + cw * 2;
  let k = 0;
  for (const [kind, val] of script) {
    if (kind === 'cmd') {
      const w = t.width(val, { font: 'mono', weight: 600, size });
      const dur = Math.max(0.3, val.length * charT);
      const timing = `animation-duration:${dur.toFixed(2)}s;animation-timing-function:steps(${val.length});animation-delay:${time.toFixed(2)}s`;
      lines.push(`<g class="out" style="animation-delay:${time.toFixed(2)}s">${prompt(y)}</g>${mono(val, cmdX, y, C.text, 600)}
<rect class="cv" style="${timing}" x="${n1(cmdX - 1)}" y="${y - 14}" width="${n1(w + 4)}" height="19" fill="${C.term}"/>
<rect class="cur c${k}" style="${timing}" x="${n1(cmdX)}" y="${y - 13}" width="${n1(cw)}" height="17" rx="1.5" fill="${C.lilac}"/>`);
      keyframes.push(`.c${k}{animation-name:c${k}}@keyframes c${k}{0%{opacity:1;transform:none}99.9%{opacity:1;transform:translateX(${n1(w)}px)}100%{opacity:0;transform:translateX(${n1(w)}px)}}`);
      k++;
      time += dur + 0.25;
    } else {
      let x = x0;
      const parts = val.map(([s, fill, weight = 500]) => {
        const g = mono(s, x, y, fill, weight);
        x += t.width(s, { font: 'mono', weight, size });
        return g;
      });
      if (x > W - 40) console.warn(`  ! about: a line runs to ${Math.round(x)} px`);
      lines.push(`<g class="out" style="animation-delay:${time.toFixed(2)}s">${parts.join('')}</g>`);
      time += 0.12;
    }
    y += lh;
  }
  // The last prompt, with a blinking caret.
  lines.push(`<g class="out" style="animation-delay:${time.toFixed(2)}s">${prompt(y)}<rect class="blink" x="${n1(cmdX)}" y="${y - 13}" width="${n1(cw)}" height="17" rx="1.5" fill="${C.lilac}"/></g>`);
  const H = y + 30;
  const css = `
.cv{transform:scaleX(0);transform-box:fill-box;transform-origin:right center;animation-name:cv;animation-fill-mode:both}
@keyframes cv{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.cur{opacity:0;animation-fill-mode:forwards}
${keyframes.join('\n')}
.out{animation:out .3s ease-out both}
@keyframes out{from{opacity:0;transform:translateY(4px)}}
.blink{animation:blink 1.1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}`;
  const body = `${stage(W, H, 22)}
<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="${C.term}"/>
<path d="M14.6 46.5H${W - 14.6}" stroke="${C.hair}" stroke-opacity=".1" stroke-width="1.2"/>
<path d="M34 26l5 4.5l-5 4.5 M42 35h8" stroke="${C.text3}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
${t.text('ashwini@iitr: ~', { x: W / 2, y: 35, anchor: 'middle', font: 'mono', weight: 500, size: 12, attrs: `fill="${C.text3}"` })}
${t.text('zsh', { x: W - 36, y: 35, anchor: 'end', font: 'mono', weight: 500, size: 12, attrs: `fill="${C.text3}"` })}
${lines.join('\n')}
<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="url(#glass)"/>
<rect x="14.6" y="14.6" width="${W - 29.2}" height="${H - 29.2}" rx="15.4" fill="none" stroke="url(#rim)" stroke-width="1.2"/>
${panel(0.5, 0.5, W - 1, H - 1, { r: 22, fill: 'none' })}`;
  return svg({
    w: W,
    h: H,
    title: 'About Ashwini Anand',
    desc: 'B.Tech in Electrical Engineering at IIT Roorkee, 2022 to 2026. Software Developer Intern at Predulive Labs, December 2025 to January 2026: onboarding flows and dashboards in React and Tailwind CSS for a job platform, and Dockerfiles for consistent deploys. Shipped InspyreX, a live social platform with 100+ registered users; 2 merged pull requests in r-huijts/strava-mcp. Open to full-stack and systems roles; learning advanced backend and system design.',
    css,
    body,
    type: t,
  });
}

/* ------------------------------------------------------------ Project cards */
export const PROJECTS = [
  { file: 'inspyrex', color: C.blue, repo: 'Social-Networking-Site', title: 'InspyreX', label: 'SOCIAL PLATFORM', metric: 'LIVE · 100+ USERS', tagline: 'A social network for hiring stories, at inspyrex.com', chips: ['TypeScript', 'React', 'Express', 'Prisma', 'PostgreSQL'], scene: 'feed' },
  { file: 'mcp-gateway', color: C.red, repo: 'MCP-gateway-for-WooCommerce-store', title: 'MCP gateway', label: 'AI INFRASTRUCTURE', metric: '3 SERVERS · 1 ENDPOINT', tagline: 'One MCP endpoint for a whole team, running on Kubernetes', chips: ['TypeScript', 'MCP', 'Kubernetes', 'Helm', 'PostgreSQL'], scene: 'gateway' },
  { file: 'market-maker', color: C.green, repo: 'Low-Latenncy-Project', title: 'Market maker', label: 'LOW LATENCY · C++20', metric: 'BINANCE SPOT', tagline: 'Pinned threads joined by lock-free queues, exact fixed-point', chips: ['C++20', 'simdjson', 'Boost', 'WebSockets', 'CMake'], scene: 'engine' },
  { file: 'signal-desk', color: C.pink, repo: 'Trading', title: 'Signal Desk', label: 'TRADING RESEARCH', metric: '59.9% HIT RATE', tagline: 'BUY, SELL or HOLD with entry, stop and targets, from 40 signals', chips: ['Python', 'FastAPI', 'pandas', 'scikit-learn', 'Groq'], scene: 'signal' },
  { file: 'noterai', color: C.red, repo: 'Note-Making-AI', title: 'NoterAI', label: 'LLM AGENT', metric: 'VOICE INPUT', tagline: 'Notes you manage by talking: an agent with tool calling', chips: ['TypeScript', 'React', 'Express', 'Prisma', 'Groq'], scene: 'agent' },
  { file: 'drone-swarm', color: C.blue, repo: 'Autonomous-formation-of-Drones-Algorithm-and-simulation', title: 'Drone formation', label: 'SWARM SIMULATION', metric: '17 DRONES', tagline: 'Formations that morph, avoid obstacles and survive a failure', chips: ['Python', 'PyBullet', 'NumPy', 'SciPy'], scene: 'swarm' },
  { file: 'cfop-solver', color: C.green, repo: 'CFOP-Rubik-s-Cube-Solver', title: 'CFOP cube solver', label: 'ALGORITHMS · C++17', metric: 'NO LIBRARIES', tagline: 'Reads a 54-sticker state and prints the moves that solve it', chips: ['C++17', 'CFOP', 'Simulation'], scene: 'cube' },
  { file: 'uncharted', color: C.pink, repo: 'uncharted-survival-8', title: 'Uncharted Survival 8', label: 'GAME · UNITY', metric: 'GAMEPLAY VIDEO', tagline: 'Third-person survival shooter with a zombie AI that hunts', chips: ['C#', 'Unity', 'NavMesh AI'], scene: 'radar' },
  { file: 'compressor', color: C.blue, repo: 'file-compressor', title: 'Compression portal', label: 'ALGORITHMS · WEB', metric: '3 ALGORITHMS', tagline: 'Huffman, RLE and LZ77 written from scratch, in the browser', chips: ['JavaScript', 'React', 'Node.js', 'Express'], scene: 'huffman' },
  { file: 'all-repos', color: C.red, repo: '', title: 'All repositories', label: 'ARCHIVE', metric: 'GITHUB', tagline: 'Games, tools and experiments, every one of them public', chips: ['C++', 'TypeScript', 'Python', 'C#'], scene: 'repos' },
];

function card(p, i) {
  const t = new Type('c');
  const W = 440, H = 272;
  const color = p.color;
  const scene = scenes[p.scene](t, color);
  const num = String(i + 1).padStart(2, '0');
  const tag = t.width(p.tagline, { size: 13, weight: 500 });
  if (tag > W - 32) console.warn(`  ! ${p.file}: tagline is ${Math.round(tag)} px, wider than ${W - 32}`);
  const tt = t.width(p.title, { font: 'display', weight: 600, size: 19, spacing: -0.2 });
  if (tt > W - 32) console.warn(`  ! ${p.file}: title is ${Math.round(tt)} px`);
  let cx = 16;
  const chips = [];
  for (const c of p.chips) {
    const w = t.width(c, { font: 'mono', weight: 500, size: 10.5 }) + 18;
    if (cx + w > W - 16) break;
    chips.push(`<rect x="${n1(cx)}" y="236" width="${n1(w)}" height="21" rx="10.5" fill="${C.hair}" fill-opacity=".06" stroke="${C.hair}" stroke-opacity=".15" stroke-width="1.1"/>${t.text(c, { x: cx + 9, y: 250, font: 'mono', weight: 500, size: 10.5, attrs: `fill="${C.text2}"` })}`);
    cx += w + 6;
  }
  const css = `${scene.css}
.sweep{animation:sweep 9s ease-in-out infinite;animation-delay:${(i * 0.9).toFixed(1)}s}
@keyframes sweep{0%{transform:translateX(0)}16%,100%{transform:translateX(${W + 200}px)}}`;
  const defs = `${scene.defs}<clipPath id="sceneClip"><rect width="${scenes.SW}" height="${scenes.SH}" rx="12"/></clipPath>
<clipPath id="cardClip"><rect width="${W}" height="${H}" rx="20"/></clipPath>
<pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" stroke="${C.hair}" stroke-opacity=".045" stroke-width="1"/></pattern>
<linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="#8b7cf6" stop-opacity="0"/><stop offset=".5" stop-color="#8b7cf6" stop-opacity=".07"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></linearGradient>`;
  const body = `<g clip-path="url(#cardClip)">${stage(W, H, 20)}
<g transform="translate(16 16)"><rect width="${scenes.SW}" height="${scenes.SH}" rx="12" fill="${C.well}"/><rect width="${scenes.SW}" height="${scenes.SH}" rx="12" fill="url(#grid)"/>
<g clip-path="url(#sceneClip)">${scene.body}</g>
<rect x=".6" y=".6" width="${scenes.SW - 1.2}" height="${scenes.SH - 1.2}" rx="11.4" fill="none" stroke="${C.hair}" stroke-opacity=".12" stroke-width="1.2"/></g>
${t.text(`${num}  ·  ${p.label}`, { x: 16, y: 174, font: 'mono', weight: 600, size: 10.5, spacing: 1.3, attrs: `fill="${core(color, 0.6)}"` })}
${t.text(p.metric, { x: W - 16, y: 174, anchor: 'end', font: 'mono', weight: 500, size: 10.5, spacing: 1.1, attrs: `fill="${C.text3}"` })}
${t.text(p.title, { x: 16, y: 202, font: 'display', weight: 600, size: 19, spacing: -0.2, attrs: `fill="${C.text}"` })}
${t.text(p.tagline, { x: 16, y: 224, size: 13, weight: 500, attrs: `fill="${C.text2}"` })}
${chips.join('')}
<g class="sweep"><rect x="-140" y="-20" width="90" height="${H + 40}" fill="url(#sw)" transform="skewX(-16)"/></g>
${tube('M28 1.4H96', color, { width: 2.6 })}
${panel(0.5, 0.5, W - 1, H - 1, { r: 20, fill: 'none' })}</g>`;
  return svg({ w: W, h: H, title: `${p.title}: ${p.tagline}`, css, defs, body, type: t });
}

/* -------------------------------------------------------------------- Stack */
const STACK = [
  ['LANGUAGES', ['C++20', 'C', 'C#', 'Python', 'TypeScript', 'JavaScript']],
  ['FRONTEND', ['React', 'React Native', 'Next.js', 'Tailwind CSS', 'Figma']],
  ['BACKEND & DATA', ['Node.js', 'Express', 'FastAPI', 'Django', 'Prisma', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Kafka', 'RabbitMQ']],
  ['CLOUD & DEVOPS', ['Docker', 'Kubernetes', 'Helm', 'AWS', 'Google Cloud', 'Firebase', 'GitHub Actions', 'Linux', 'Git']],
  ['AI & AGENTS', ['MCP', 'LLM tool calling', 'Groq', 'scikit-learn']],
  ['GAMES & SIM', ['Unity', 'Unreal Engine', 'PyBullet']],
];

function stack() {
  const t = new Type('k');
  const W = 880;
  const labelW = 150;
  const rows = [];
  let y = 28;
  let n = 0;
  STACK.forEach(([group, items], g) => {
    const color = NEON[g % 4];
    let x = 28 + labelW;
    let rowY = y;
    const chips = [];
    for (const item of items) {
      const w = t.width(item, { size: 13, weight: 500 }) + 36;
      if (x + w > W - 28) {
        x = 28 + labelW;
        rowY += 38;
      }
      chips.push(`<rect x="${n1(x)}" y="${rowY}" width="${n1(w)}" height="30" rx="15" fill="${C.hair}" fill-opacity=".055" stroke="${C.hair}" stroke-opacity=".15" stroke-width="1.1"/><circle cx="${n1(x + 15)}" cy="${rowY + 15}" r="3.4" fill="${color}" fill-opacity=".35"/><circle class="led" style="animation-delay:${(n * 0.09).toFixed(2)}s" cx="${n1(x + 15)}" cy="${rowY + 15}" r="3.4" fill="${core(color, 0.45)}"/>${t.text(item, { x: x + 25, y: rowY + 19.5, size: 13, weight: 500, attrs: `fill="${C.text}"` })}`);
      x += w + 8;
      n++;
    }
    rows.push(`${t.text(group, { x: 28, y: y + 19, font: 'mono', weight: 600, size: 11, spacing: 1.4, attrs: `fill="${core(color, 0.6)}"` })}${chips.join('')}`);
    y = rowY + 30 + 16;
    if (g < STACK.length - 1) rows.push(`<path d="M28 ${y - 8}H${W - 28}" stroke="${C.hair}" stroke-opacity=".07" stroke-width="1.2"/>`);
  });
  const H = y + 12;
  const css = `
.led{opacity:.25;animation:led 5s ease-in-out infinite}
@keyframes led{0%,100%{opacity:.25}8%{opacity:1}22%{opacity:.25}}`;
  const body = `${stage(W, H, 22)}${rows.join('\n')}${panel(0.5, 0.5, W - 1, H - 1, { r: 22, fill: 'none' })}`;
  return svg({
    w: W,
    h: H,
    title: 'Tech stack',
    desc: STACK.map(([g, items]) => `${g.toLowerCase()}: ${items.join(', ')}`).join('. '),
    css,
    body,
    type: t,
  });
}

/* ------------------------------------------------------------------- Footer */
function footer() {
  const t = new Type('f');
  const W = 880, H = 112;
  const segW = (W - 112) / 4;
  const tubes = NEON.map((c, i) => tube(`M${n1(56 + i * segW + 4)} 34H${n1(56 + (i + 1) * segW - 4)}`, c, { width: 3 })).join('');
  const css = `
.run{animation:run 6s linear infinite}
@keyframes run{from{transform:translateX(0)}to{transform:translateX(${W - 112}px)}}`;
  const body = `${stage(W, H, 22)}
${tubes}
<g class="run"><circle cx="56" cy="34" r="14" fill="url(#fh)"/><circle cx="56" cy="34" r="2.6" fill="${C.violet}"/></g>
${t.text('Every picture on this page is drawn by code in this repository.', { x: W / 2, y: 70, anchor: 'middle', size: 14, weight: 500, attrs: `fill="${C.text}"` })}
${t.text('The telemetry and activity panels redraw themselves every day from live data.', { x: W / 2, y: 91, anchor: 'middle', size: 12.5, weight: 400, attrs: `fill="${C.text3}"` })}
${panel(0.5, 0.5, W - 1, H - 1, { r: 22, fill: 'none' })}`;
  const defs = `<radialGradient id="fh"><stop offset="0" stop-color="#8b7cf6" stop-opacity=".55"/><stop offset=".35" stop-color="#8b7cf6" stop-opacity=".22"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></radialGradient>`;
  return svg({ w: W, h: H, title: 'Every picture on this page is drawn by code in this repository; the live panels redraw every day.', css, defs, body, type: t });
}

/* ---------------------------------------------------------------------- Run */
const only = process.argv[2];
const jobs = [
  ['header.svg', header],
  ...LINKS.map((l, i) => [`link-${l.file}.svg`, () => button(l, i)]),
  ...SECTIONS.map((s, i) => [`section-${s.file}.svg`, () => section(s, i)]),
  ['about.svg', about],
  ...PROJECTS.map((p, i) => [`project-${p.file}.svg`, () => card(p, i)]),
  ['stack.svg', stack],
  ['footer.svg', footer],
];
for (const [name, fn] of jobs) if (!only || name.includes(only)) out(name, fn());
