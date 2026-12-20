// PRD 4.4 — the Case Room. 180x120 logical pixels. The character (current rank) sits at a desk under a lamp;
// case files pile up with the streak tier (1..6).
import { Pix } from './pixel.js';
import { sprite } from './sprites.js';

export const W = 180, H = 120;
const FLOOR = 94;

// Deterministic pseudo-random so the room looks the same every time.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// A stack of folders: n files, each 2px tall, w wide, bottom at y.
export function stack(p, x, y, n, w = 9, seed = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const yy = y - 2 * (i + 1), off = Math.floor(r() * 3) - 1, folder = r() < 0.55;
    p.hline(x + off, yy, w, folder ? 'amber' : 'muted');
    p.hline(x + off, yy + 1, w, folder ? 'border' : 'panel');
    p.set(x + off, yy, folder ? 'text' : 'muted');
    if (r() < 0.25) p.set(x + off + w - 2, yy, 'red');            // red tab on some files
    if (r() < 0.3) p.hline(x + off + 1, yy, Math.floor(w / 2), 'text'); // paper sticking out
  }
  return y - 2 * n;
}
// A cardboard file box (14x10) with a label.
export function box(p, x, y, seed = 1) {
  p.rect(x, y - 10, 14, 10, 'muted'); p.rect(x, y - 10, 14, 2, 'text'); p.hline(x, y - 8, 14, 'border');
  p.rect(x + 4, y - 6, 6, 3, 'text'); p.hline(x + 5, y - 5, 4, 'muted');
  p.vline(x + 13, y - 10, 10, 'border'); p.vline(x, y - 8, 8, 'muted');
  if (seed % 3 === 0) p.set(x + 11, y - 9, 'red');
}

function room(tier) {
  const p = new Pix(W, H);
  // back wall with dithered falloff away from the lamp
  p.rect(0, 0, W, FLOOR, 'panel');
  p.dither(0, 0, W, FLOOR, 'bg', 0.35);
  // wainscot line + baseboard
  p.hline(0, 62, W, 'border'); p.rect(0, FLOOR - 3, W, 3, 'border');
  // window with blinds on the back wall (city glow)
  p.rect(20, 16, 34, 30, 'bg'); p.rect(19, 15, 36, 1, 'border'); p.rect(19, 46, 36, 1, 'border');
  p.vline(19, 15, 32, 'border'); p.vline(54, 15, 32, 'border');
  for (let y = 17; y < 46; y += 3) p.hline(20, y, 34, 'border');
  p.dither(21, 34, 32, 11, 'muted', 0.15); p.set(30, 40, 'amber').set(44, 37, 'amber');
  // door on the right wall
  p.rect(148, 28, 24, FLOOR - 28, 'border'); p.rect(150, 30, 20, FLOOR - 30, tier >= 6 ? 'bg' : 'panel');
  if (tier < 6) { p.rect(153, 34, 14, 10, 'border'); p.set(166, 62, 'amber'); p.hline(154, 39, 12, 'muted'); }
  else { p.rect(170, 30, 6, FLOOR - 30, 'panel'); p.vline(170, 30, FLOOR - 30, 'muted'); p.dither(150, 70, 20, 24, 'border', 0.3); }
  // floor boards
  p.rect(0, FLOOR, W, H - FLOOR, 'border');
  for (let y = FLOOR + 4; y < H; y += 6) p.hline(0, y, W, 'panel');
  p.dither(0, FLOOR, W, H - FLOOR, 'panel', 0.3);
  // case board on the wall (pins + red string)
  p.rect(108, 14, 34, 24, 'border'); p.rect(109, 15, 32, 22, 'panel');
  [[112, 18], [126, 17], [133, 26], [115, 28], [124, 31]].forEach(([x, y]) => { p.rect(x, y, 5, 4, 'text'); p.set(x + 2, y, 'red'); });
  p.line(114, 19, 128, 18, 'red'); p.line(128, 18, 135, 27, 'red'); p.line(135, 27, 126, 32, 'red'); p.line(117, 29, 126, 32, 'red');
  return p;
}

function desk(p) {
  // desk top and front panel
  p.rect(52, 80, 76, 3, 'muted'); p.hline(52, 80, 76, 'text'); p.dither(52, 81, 76, 2, 'border', 0.3);
  p.rect(54, 83, 72, 20, 'border'); p.rect(56, 85, 22, 16, 'panel'); p.rect(102, 85, 22, 16, 'panel');
  p.hline(62, 92, 10, 'muted'); p.hline(108, 92, 10, 'muted');   // drawer pulls
  p.rect(54, 103, 3, 9, 'border'); p.rect(123, 103, 3, 9, 'border');
}

function lamp(p) {
  // banker's desk lamp: base, stem, amber shade, warm pool of light on the desk
  p.rect(58, 78, 9, 2, 'muted'); p.hline(58, 78, 9, 'text'); p.vline(62, 69, 9, 'muted');
  p.rows([[64, 60, 66], [65, 58, 68], [66, 57, 69], [67, 56, 70]], 'amber'); p.hline(60, 64, 7, 'text');
  p.hline(57, 68, 13, 'border');
  p.hline(54, 80, 28, 'amber'); p.dither(54, 81, 30, 2, 'amber', 0.5); p.hline(58, 80, 18, 'text');
}

export function caseRoom(rank, tier) {
  const p = room(tier);
  const r = rng(tier * 97);
  // vignette on the room itself (objects stay crisp)
  p.dither(0, 0, 14, FLOOR, 'bg', 0.4); p.dither(W - 8, 0, 8, FLOOR, 'bg', 0.35); p.dither(0, 0, W, 6, 'bg', 0.5);
  // tier 4+: boxes against the walls
  if (tier >= 4) {
    const cols = tier >= 5 ? [2, 16, 30, 132, 160] : [4, 18, 134];
    cols.forEach((x, i) => {
      const n = tier >= 5 ? (x < 50 ? 8 : 6) : 2 + (i % 2);
      for (let k = 0; k < n; k++) box(p, x + ((k * 3) % 4) - 1, FLOOR - k * 10, i + k);
    });
  }
  // tier 5+: files stacked nearly to the ceiling behind the desk, leaving a path
  if (tier >= 5) {
    [42, 54, 122, 134].forEach((x, i) => stack(p, x, FLOOR, 38 + Math.floor(r() * 6), 10, 50 + i));
  }
  // character, seated behind the desk (desk hides the legs)
  const s = sprite(rank);
  p.blit(s, 58, 32);
  desk(p);
  lamp(p);
  // files on the desk
  if (tier === 1) stack(p, 104, 80, 3, 10, 3);
  if (tier >= 2) { stack(p, 98, 80, 8, 10, 4); stack(p, 110, 80, 11, 10, 5); stack(p, 76, 80, 6, 9, 6); }
  if (tier >= 3) {
    // stacks on the floor around the desk
    [[36, 9], [44, 6], [130, 10], [140, 7], [24, 5], [118, 4]].forEach(([x, n], i) => stack(p, x, H - 6 + (i % 2) * 2, n + (tier >= 4 ? 4 : 0), 9, 20 + i));
  }
  if (tier >= 6) {
    // spilling out of the door and across the floor
    for (let i = 0; i < 9; i++) stack(p, 150 + (i % 3) * 7, H - 2 - (i % 2) * 6, 2 + (i % 3), 7, 70 + i);
    for (let i = 0; i < 14; i++) { const x = 120 + Math.floor(r() * 58), y = FLOOR + 2 + Math.floor(r() * 22); p.rect(x, y, 4, 2, r() < 0.5 ? 'text' : 'muted'); }
    stack(p, 118, 80, 16, 9, 90); stack(p, 70, 80, 5, 8, 91);
  }
  return p;
}

// Papers flying for tier 6 (animated overlay).
export function flyingPapers(p, t) {
  for (let i = 0; i < 6; i++) {
    const x = (150 + i * 23 - t * (2 + i % 3)) % 200 - 10, y = 20 + ((i * 37 + t * 1.5) % 70) + Math.round(Math.sin((t + i * 5) / 3) * 3);
    p.rect(Math.round(x), Math.round(y), 3 + (t + i) % 2, 2, i % 2 ? 'text' : 'muted');
  }
  return p;
}
