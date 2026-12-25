// Text as vector outlines. GitHub shows README pictures as images under a strict content
// policy, so an SVG there cannot load or embed a font; every word is drawn as glyph outlines
// instead, and looks the same on every screen. Each glyph is defined once per picture and
// reused, which keeps the files small.
//
// Fonts (SIL Open Font License 1.1, licences beside them in fonts/): Unbounded for display,
// Inter for text, JetBrains Mono for labels and code.

import { readFileSync } from 'node:fs';
import * as fontkit from 'fontkit';

// Static weights (Fontsource's Latin WOFF files): fontkit reads these reliably, where its
// variable-WOFF2 path breaks on composite glyphs.
const FAMILIES = {
  display: { file: 'unbounded', weights: [300, 600, 700] },
  sans: { file: 'inter', weights: [400, 500, 600, 700] },
  mono: { file: 'jetbrains-mono', weights: [400, 500, 600, 700] },
};
const faces = new Map();

function face(family, weight) {
  const { file, weights } = FAMILIES[family];
  const w = weights.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  const key = `${family}-${w}`;
  if (!faces.has(key)) faces.set(key, fontkit.create(readFileSync(new URL(`../fonts/${file}-latin-${w}-normal.woff`, import.meta.url))));
  return faces.get(key);
}

const round = (d) => d.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n))));

/** One picture's glyph store: lays out text and remembers which glyph outlines it used. */
export class Type {
  constructor(prefix = 'g') {
    this.prefix = prefix;
    this.glyphs = new Map(); // key -> { id, d }
  }

  layout(str, { font = 'sans', weight = 400, size = 16, spacing = 0, features }) {
    const f = face(font, weight);
    // JetBrains Mono's code ligatures (++, ->, ==) are off: the Latin subset lacks some of
    // their glyph data, and labels read better letter by letter anyway.
    const run = f.layout(str, features ?? (font === 'mono' ? { calt: false, liga: false } : []));
    const s = size / f.unitsPerEm;
    const ls = spacing / s; // letter spacing, in font units
    let x = 0;
    const missing = run.glyphs.filter((g) => g.id === 0);
    if (missing.length) console.warn(`  ! "${str}": ${missing.length} character(s) not in ${font}; draw them as shapes`);
    const items = run.glyphs.map((g, i) => {
      const p = run.positions[i];
      const key = `${font}${weight}-${g.id}`;
      if (!this.glyphs.has(key)) this.glyphs.set(key, { id: `${this.prefix}${this.glyphs.size}`, d: round(g.path.toSVG()) });
      const item = { id: this.glyphs.get(key).id, x: x + p.xOffset, y: p.yOffset, empty: !g.path.commands.length };
      x += p.xAdvance + (i < run.glyphs.length - 1 ? ls : 0);
      return item;
    });
    return { items, width: x * s, s };
  }

  /** Width of a line of text, in px. */
  width(str, opts) {
    return this.layout(str, opts).width;
  }

  /**
   * A line of text as outlines. x, y is the baseline start (or middle / end with anchor).
   * Extra attributes (fill, opacity, class, style) go on the group.
   */
  text(str, { x = 0, y = 0, anchor = 'start', attrs = '', ...opts } = {}) {
    const { items, width, s } = this.layout(str, opts);
    const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    const uses = items.filter((g) => !g.empty).map((g) => `<use href="#${g.id}" x="${Math.round(g.x)}"${g.y ? ` y="${Math.round(-g.y)}"` : ''}/>`).join('');
    return `<g transform="translate(${x0.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(5)} ${(-s).toFixed(5)})"${attrs ? ` ${attrs}` : ''}>${uses}</g>`;
  }

  /** The <path> definitions every text() call so far has used. */
  defs() {
    return [...this.glyphs.values()].map((g) => `<path id="${g.id}" d="${g.d}"/>`).join('');
  }
}

/** Splits text into lines no wider than maxWidth px. */
export function wrap(type, str, maxWidth, opts) {
  const words = str.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && type.width(next, opts) > maxWidth) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
