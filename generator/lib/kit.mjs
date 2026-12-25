// The look shared by every picture: white panels with a lilac rim and a soft shadow, and neon
// tubes in blue, red, green and pink, deep enough to read on white. Every picture carries its
// own white background, so it looks the same on GitHub's light and dark themes.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const C = {
  well: '#f6f4fd', // the windows inside cards
  term: '#fbfaff', // the console body
  hair: '#2a2350', // hairlines and tints, always used at a low opacity
  violet: '#6b5cff',
  lilac: '#8b7cf6',
  text: '#15122e',
  text2: '#3f3a66',
  text3: '#6c6891',
  line: 'rgba(42,35,80,0.12)',
  blue: '#2f7cf6',
  red: '#ef2d56',
  green: '#12b76a',
  pink: '#d9369f',
  lime: '#65a30d',
  amber: '#e08a00',
  cyan: '#0aa5c2',
};
export const NEON = [C.blue, C.red, C.green, C.pink];

const mix = (hex, to, t) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * t));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** The hot, nearly white centre of a neon tube. */
export const hot = (hex, keep = 0.28) => mix(hex, [255, 255, 255], 1 - keep);

/** A deeper shade of an accent: what its text and dots are drawn in, so they read on white. */
export const core = (hex) => mix(hex, [0, 0, 0], 0.22);

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const n1 = (v) => (Math.round(v * 10) / 10).toString();

// Gradients and filters every picture can use. A glow filter blurs what it is given and lays
// the blur under the original, so a thin line becomes a lit tube. Its region is the whole
// picture (user space): a straight line has a flat bounding box, and a region sized to that
// would draw nothing at all.
const baseDefs = (w, h) => `
<linearGradient id="stage" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fcfbff"/><stop offset="1" stop-color="#f4f1ff"/></linearGradient>
<radialGradient id="glowR" cx=".74" cy=".36" r=".6"><stop offset="0" stop-color="#8b7cf6" stop-opacity=".13"/><stop offset="1" stop-color="#8b7cf6" stop-opacity="0"/></radialGradient>
<radialGradient id="glowL" cx=".06" cy="1" r=".7"><stop offset="0" stop-color="#ff7ad9" stop-opacity=".08"/><stop offset="1" stop-color="#ff7ad9" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".11"/><stop offset=".36" stop-color="#ffffff" stop-opacity=".03"/><stop offset=".58" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity=".04"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9c0f2"/><stop offset=".3" stop-color="#e0dbf6"/><stop offset=".7" stop-color="#e9e6f8"/><stop offset="1" stop-color="#d6cff3"/></linearGradient>
<linearGradient id="well" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#faf9fe"/></linearGradient>
<filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}"><feGaussianBlur stdDeviation="2.6" result="b"/><feGaussianBlur in="SourceGraphic" stdDeviation="1" result="t"/><feMerge><feMergeNode in="b"/><feMergeNode in="t"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" filterUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}"><feGaussianBlur stdDeviation="6"/></filter>`;

/** The stage behind a whole picture: violet gradient, two soft lights, rounded corners. */
export function stage(w, h, r = 22) {
  return `<rect width="${w}" height="${h}" rx="${r}" fill="url(#stage)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#glowR)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#glowL)"/>`;
}

/** A panel: white (or clear), a sheen from the top-left, a lilac rim and a soft shadow. */
export function panel(x, y, w, h, { r = 16, fill = 'url(#well)', rim = true, shadow = fill !== 'none' } = {}) {
  return `${shadow ? `<rect x="${n1(x)}" y="${n1(y + 4)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="#5a48d8" fill-opacity=".1" filter="url(#soft)"/>` : ''}<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}"/><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="url(#glass)"/>${
    rim ? `<rect x="${n1(x + 0.6)}" y="${n1(y + 0.6)}" width="${n1(w - 1.2)}" height="${n1(h - 1.2)}" rx="${r - 0.6}" fill="none" stroke="url(#rim)" stroke-width="1.2"/>` : ''
  }`;
}

/** A neon tube along a path: glow, colour, and a hot core. */
export function tube(d, color, { width = 2.6, cls = '', attrs = '' } = {}) {
  return `<g class="${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round"${attrs ? ` ${attrs}` : ''}><path d="${d}" stroke="${color}" stroke-width="${width}" filter="url(#glow)" opacity=".95"/><path d="${d}" stroke="${hot(color, 0.7)}" stroke-width="${Math.max(1, width * 0.4).toFixed(2)}"/></g>`;
}

const MOTION_OFF = '@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}';

/** A whole SVG document. type is the picture's glyph store (its outlines go into defs). */
export function svg({ w, h, title, desc = '', css = '', defs = '', body, type }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title><desc id="desc">${esc(desc || title)}</desc>
<style>${css}${MOTION_OFF}</style>
<defs>${baseDefs(w, h)}${defs}${type ? type.defs() : ''}</defs>
${body}
</svg>
`;
}

export function save(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return content.length;
}
