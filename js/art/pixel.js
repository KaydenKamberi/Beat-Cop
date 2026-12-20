// Tiny pixel-buffer used by all art. Works in the browser and in Node (tests).
import { PALETTE, CODE } from './palette.js';

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  get(x, y) { return (x < 0 || y < 0 || x >= this.w || y >= this.h) ? null : this.d[y * this.w + x]; }
  set(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || c == null) return this;
    this.d[y * this.w + x] = PALETTE[c] ? c : (CODE[c] || c);
    return this;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  hline(x, y, w, c) { return this.rect(x, y, w, 1, c); }
  vline(x, y, h, c) { return this.rect(x, y, 1, h, c); }
  line(x0, y0, x1, y1, c) {
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
    for (;;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    return this;
  }
  // Fill a polygon-ish shape described row by row: rows = [[y, x0, x1], ...]
  rows(list, c) { for (const [y, a, b] of list) this.hline(a, y, b - a + 1, c); return this; }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++)
      if ((x * x) / (rx * rx + 0.3) + (y * y) / (ry * ry + 0.3) <= 1) this.set(cx + x, cy + y, c);
    return this;
  }
  // Ordered dither between two colors inside a rect (density 0..1)
  dither(x, y, w, h, c, density = 0.5) {
    const M = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
      if ((M[(y + j) & 3][(x + i) & 3] + 0.5) / 16 < density) this.set(x + i, y + j, c);
    return this;
  }
  // Light: shift pixels one step up the dark ramp (bg→panel→border→muted), dithered by density.
  light(x, y, w, h, density = 1, warm = 0) {
    const M = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    const UP = { bg: 'panel', panel: 'border', border: 'muted' };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x + i, Y = y + j, c = this.get(X, Y);
      if (!c || !UP[c]) continue;
      const m = (M[Y & 3][X & 3] + 0.5) / 16;
      if (m < density) this.set(X, Y, (warm && m < warm && c !== 'bg') ? 'amber' : UP[c]);
    }
    return this;
  }
  // Paste a grid of single-char codes ('.' = transparent)
  grid(x, y, lines) {
    lines.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') this.set(x + i, y + j, ch); }));
    return this;
  }
  // Draw another Pix on top (transparent pixels skipped). flip = mirror horizontally.
  blit(src, x, y, flip = false) {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const c = src.d[j * src.w + i]; if (c) this.set(x + (flip ? src.w - 1 - i : i), y + j, c);
    }
    return this;
  }
  // Add a 1px outline around all filled pixels (consistent sprite outlines).
  outline(c = 'bg') {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
    }
    for (const [x, y] of add) this.set(x, y, c);
    return this;
  }
  clone() { const p = new Pix(this.w, this.h); p.d = this.d.slice(); return p; }
  colorsUsed() { return [...new Set(this.d.filter(Boolean))]; }
}

const rgbCache = {};
function rgb(name) {
  if (!rgbCache[name]) { const h = PALETTE[name]; rgbCache[name] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
  return rgbCache[name];
}

// Render to a canvas 2D context at integer scale.
export function draw(ctx, pix, ox = 0, oy = 0) {
  const img = ctx.createImageData(pix.w, pix.h);
  for (let i = 0; i < pix.d.length; i++) {
    const c = pix.d[i]; if (!c) continue;
    const [r, g, b] = rgb(c); img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  const tmp = document.createElement('canvas'); tmp.width = pix.w; tmp.height = pix.h;
  tmp.getContext('2d').putImageData(img, 0, 0);
  ctx.drawImage(tmp, ox, oy);
}

// Make a crisp canvas element for a Pix at CSS scale.
export function toCanvas(pix, scale = 2, cls = '') {
  const c = document.createElement('canvas'); c.width = pix.w; c.height = pix.h;
  c.style.width = pix.w * scale + 'px'; c.style.height = pix.h * scale + 'px';
  c.className = 'pix ' + cls; draw(c.getContext('2d'), pix); return c;
}
