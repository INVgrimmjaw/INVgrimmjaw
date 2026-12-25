// The look shared by every picture: the violet stage and glass of the future portfolio, and
// its neon tubes in blue, red, green and pink. Every picture is dark in itself, so it reads
// the same on GitHub's light and dark themes.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const C = {
  ink0: '#06021c',
  ink1: '#0c0731',
  ink2: '#110a4c',
  ink3: '#1d138a',
  ink4: '#4334dc',
  violet: '#6b5cff',
  lilac: '#b3a6ff',
  text: '#f4f2ff',
  text2: '#cfc9f5',
  text3: '#9a93cf',
  line: 'rgba(255,255,255,0.12)',
  blue: '#50b0ff',
  red: '#ff3d5e',
  green: '#3dff8b',
  pink: '#ff54da',
  lime: '#c6ff6b',
  amber: '#ffc65e',
  cyan: '#7fe3ff',
};
export const NEON = [C.blue, C.red, C.green, C.pink];

/** A colour mixed towards white: the hot core of a neon tube. */
export function core(hex, keep = 0.28) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(255 - (255 - v) * keep));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const n1 = (v) => (Math.round(v * 10) / 10).toString();

// Gradients and filters every picture can use. A glow filter blurs what it is given and lays
// the blur under the original, so a thin line becomes a lit tube. Its region is the whole
// picture (user space): a straight line has a flat bounding box, and a region sized to that
// would draw nothing at all.
const baseDefs = (w, h) => `
<linearGradient id="stage" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.ink0}"/><stop offset=".52" stop-color="${C.ink2}"/><stop offset="1" stop-color="${C.ink3}"/></linearGradient>
<radialGradient id="glowR" cx=".74" cy=".36" r=".6"><stop offset="0" stop-color="#7864ff" stop-opacity=".55"/><stop offset="1" stop-color="#7864ff" stop-opacity="0"/></radialGradient>
<radialGradient id="glowL" cx=".06" cy="1" r=".7"><stop offset="0" stop-color="#4632d2" stop-opacity=".5"/><stop offset="1" stop-color="#4632d2" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".11"/><stop offset=".36" stop-color="#ffffff" stop-opacity=".03"/><stop offset=".58" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity=".04"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".62"/><stop offset=".3" stop-color="#ffffff" stop-opacity=".16"/><stop offset=".7" stop-color="#ffffff" stop-opacity=".07"/><stop offset="1" stop-color="#ffffff" stop-opacity=".2"/></linearGradient>
<linearGradient id="well" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140c45" stop-opacity=".92"/><stop offset="1" stop-color="#0a0627" stop-opacity=".95"/></linearGradient>
<filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}"><feGaussianBlur stdDeviation="2.6" result="b"/><feGaussianBlur in="SourceGraphic" stdDeviation="1" result="t"/><feMerge><feMergeNode in="b"/><feMergeNode in="t"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" filterUnits="userSpaceOnUse" x="-40" y="-40" width="${w + 80}" height="${h + 80}"><feGaussianBlur stdDeviation="6"/></filter>`;

/** The stage behind a whole picture: violet gradient, two soft lights, rounded corners. */
export function stage(w, h, r = 22) {
  return `<rect width="${w}" height="${h}" rx="${r}" fill="url(#stage)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#glowR)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#glowL)"/>`;
}

/** A glass panel: dark well (or clear), the sheen from the top-left, and a lit rim. */
export function panel(x, y, w, h, { r = 16, fill = 'url(#well)', rim = true } = {}) {
  return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}"/><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="url(#glass)"/>${
    rim ? `<rect x="${n1(x + 0.6)}" y="${n1(y + 0.6)}" width="${n1(w - 1.2)}" height="${n1(h - 1.2)}" rx="${r - 0.6}" fill="none" stroke="url(#rim)" stroke-width="1.2"/>` : ''
  }`;
}

/** A neon tube along a path: glow, colour, and a hot core. */
export function tube(d, color, { width = 2.6, cls = '', attrs = '' } = {}) {
  return `<g class="${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round"${attrs ? ` ${attrs}` : ''}><path d="${d}" stroke="${color}" stroke-width="${width}" filter="url(#glow)" opacity=".95"/><path d="${d}" stroke="${core(color)}" stroke-width="${Math.max(1, width * 0.4).toFixed(2)}"/></g>`;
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
