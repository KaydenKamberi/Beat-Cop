// PRD 4.3 — home screen scenes, one per rank. 180x120 logical pixels.
// Each scene = static background (built once) + per-frame overlays (rain, lamp flicker, swaying bulb).
import { Pix } from './pixel.js';
import { sprite, suspect } from './sprites.js';

export const W = 180, H = 120;
const GROUND = 100;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function skyline(p, seed, top = 30) {
  const r = rng(seed);
  // far buildings (panel) and near buildings (border), a few lit windows
  for (let x = 0; x < W;) {
    const w = 12 + Math.floor(r() * 18), hgt = 20 + Math.floor(r() * 40);
    p.rect(x, GROUND - 30 - hgt + 30 - 10, w, hgt + 10, 'panel');
    for (let wy = GROUND - 30 - hgt + 24; wy < GROUND - 12; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) {
      const q = r(); if (q < 0.08) p.rect(wx, wy, 2, 2, 'amber'); else if (q < 0.2) p.rect(wx, wy, 2, 2, 'border');
    }
    x += w + 1;
  }
  p.dither(0, top, W, 40, 'bg', 0.25);
}

function wetStreet(p) {
  p.rect(0, GROUND, W, H - GROUND, 'panel');
  p.hline(0, GROUND, W, 'muted'); p.hline(0, GROUND + 1, W, 'border');      // curb
  p.dither(0, GROUND + 2, W, H - GROUND - 2, 'bg', 0.45);
  for (let y = GROUND + 6; y < H; y += 5) p.dither(0, y, W, 1, 'border', 0.5); // wet sheen
}

function streetLamp(p, x, top) {
  p.rect(x, top, 2, GROUND - top, 'border'); p.vline(x, top, GROUND - top, 'muted');
  p.rect(x - 2, GROUND - 3, 6, 3, 'border');
  p.hline(x, top, 10, 'border'); p.rect(x + 7, top + 1, 7, 2, 'border');   // arm + head
}
function lampLight(p, x, top, on, reach = GROUND) {
  // lamp bulb + cone of light + pool and reflection on the wet street
  p.rect(x + 8, top + 3, 5, 1, on ? 'text' : 'muted');
  if (!on) return;
  for (let y = top + 4; y < reach; y++) {
    const half = Math.floor((y - top) * 0.42), k = (y - top) / (reach - top);
    p.light(x + 10 - half, y, half * 2 + 1, 1, 0.75 - k * 0.35);
  }
  p.set(x + 9, top + 4, 'amber').set(x + 10, top + 4, 'amber').set(x + 11, top + 4, 'amber');
  p.light(x - 6, GROUND - 2, 34, 4, 0.9, 0.2);
  for (let y = GROUND + 4; y < H; y += 2) p.light(x + 6 - (y % 3), y, 9, 1, 0.8, 0.3); // reflection streak
}

// ---- Rain (shared) ----
export function rain(p, t, { count = 70, seed = 7, floor = H, x0 = 0, x1 = W } = {}) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const sx = x0 + r() * (x1 - x0 + 40), sp = 5 + r() * 3, len = r() < 0.4 ? 4 : 3, near = r() < 0.35;
    const y = (r() * 200 + t * sp) % (floor + 20) - 10, x = Math.round(sx - (y * 0.25)) % (x1 - x0 + 30) + x0;
    for (let k = 0; k < len; k++) p.set(x - Math.floor(k / 3), Math.round(y) + k, near ? 'muted' : 'border');
    if (y > floor - 6 && y < floor) { p.set(x - 1, floor - 1, 'muted'); p.set(x + 1, floor - 1, 'muted'); } // splash
  }
  return p;
}
// Flicker pattern: mostly on, occasional quick blinks.
export function flickerOn(t, seed = 1) { const k = (t * 7 + seed * 13) % 53; return !(k === 3 || k === 4 || k === 19 || k === 40); }

// ---------------- Scene 1: Rookie — street corner, street lamp, rain ----------------
function rookieBg(rank) {
  const p = new Pix(W, H);
  p.rect(0, 0, W, H, 'bg');
  skyline(p, 11);
  // corner building on the right with a dark doorway and a neon sign
  p.rect(128, 20, 52, GROUND - 20, 'border'); p.dither(128, 20, 52, GROUND - 20, 'panel', 0.5);
  for (let y = 24; y < GROUND; y += 4) p.hline(128, y, 52, 'panel');
  p.rect(146, 64, 18, 36, 'bg'); p.hline(144, 63, 22, 'muted');
  p.rect(134, 30, 40, 11, 'bg'); p.rect(135, 31, 38, 9, 'panel');                     // neon sign box
  // "24 HR" neon in red/amber pixels
  // "24 HR" in a 3x5 pixel font
  const N = ['rrr.r.r..r.r.rr.', '..r.r.r..r.r.r.r', 'rrr.rrr..rrr.rr.', 'r.....r..r.r.r.r', 'rrr...r..r.r.r.r'];
  p.grid(146, 33, N);
  wetStreet(p);
  // fire hydrant + sign post
  p.rect(110, 92, 6, 8, 'red'); p.rect(109, 94, 8, 2, 'red'); p.set(110, 92, 'muted');
  p.rect(16, 60, 1, 40, 'muted'); p.rect(11, 56, 11, 5, 'muted'); p.hline(12, 58, 9, 'border');
  streetLamp(p, 46, 22);
  return p;
}
function rookieFrame(bg, rank, t) {
  const p = bg.clone();
  const on = flickerOn(t, 1);
  lampLight(p, 46, 22, on);
  // neon flicker
  if (t % 23 === 5) p.dither(135, 31, 38, 9, 'panel', 0.7);
  p.blit(sprite(rank), 62, GROUND - 62);
  rain(p, t, { count: 80, seed: 3 });
  return p;
}

// ---------------- Scene 2: Cop — beside a parked patrol car, red & blue light on wet street ----------------
function car(p, x, y) {
  // body
  p.rows([[y - 16, x + 22, x + 54], [y - 15, x + 20, x + 56], [y - 14, x + 18, x + 58], [y - 13, x + 16, x + 60], [y - 12, x + 14, x + 62]], 'border');
  p.rect(x + 2, y - 11, 80, 10, 'border'); p.rect(x, y - 8, 84, 6, 'border');
  p.rect(x + 2, y - 11, 80, 4, 'text');                                                   // white door band
  p.hline(x + 2, y - 7, 80, 'muted');
  // windows
  p.rows([[y - 15, x + 24, x + 36], [y - 14, x + 22, x + 36], [y - 13, x + 20, x + 36]], 'bg');
  p.rows([[y - 15, x + 39, x + 52], [y - 14, x + 39, x + 54], [y - 13, x + 39, x + 56]], 'bg');
  p.set(x + 26, y - 15, 'muted');
  // door star badge + text line
  p.rect(x + 42, y - 10, 3, 2, 'amber'); p.hline(x + 26, y - 9, 10, 'border');
  // wheels
  for (const wx of [x + 16, x + 64]) { p.ellipse(wx, y - 1, 6, 5, 'bg'); p.ellipse(wx, y - 1, 3, 2, 'muted'); p.set(wx, y - 1, 'border'); }
  // headlight / taillight
  p.rect(x + 82, y - 9, 2, 2, 'text'); p.rect(x, y - 9, 2, 2, 'red');
  p.outline('bg');
}
function copBg(rank) {
  const p = new Pix(W, H);
  p.rect(0, 0, W, H, 'bg');
  skyline(p, 23);
  wetStreet(p);
  streetLamp(p, 14, 30);
  car(p, 88, GROUND + 6);
  return p;
}
function copFrame(bg, rank, t) {
  const p = bg.clone();
  lampLight(p, 14, 30, flickerOn(t, 2));
  // light bar: alternates red / blue(slate) — blue is the palette's cold slate (muted)
  const phase = Math.floor(t / 2) % 2;
  const L = phase ? 'red' : 'muted', R = phase ? 'muted' : 'red';
  p.rect(115, GROUND - 13, 7, 3, L); p.rect(122, GROUND - 13, 7, 3, R); p.hline(115, GROUND - 14, 14, 'panel');
  // glow washing over the wet street and the car side
  p.dither(70, GROUND + 2, 100, H - GROUND - 2, L, 0.18);
  p.dither(96, GROUND - 30, 50, 16, L, 0.06);
  p.dither(110, GROUND - 16, 25, 3, R, 0.3);
  p.blit(sprite(rank), 34, GROUND - 62);
  rain(p, t, { count: 75, seed: 9 });
  return p;
}

// ---------------- Scene 3: Detective — rainy alley, brick walls, fire escape, flickering lamp ----------------
function bricks(p, x, y, w, h, base = 'border') {
  p.rect(x, y, w, h, base);
  for (let yy = y; yy < y + h; yy += 4) {
    p.hline(x, yy, w, 'panel');
    for (let xx = x + ((yy / 4) % 2 ? 0 : 4); xx < x + w; xx += 8) p.vline(xx, yy, 4, 'panel');
  }
}
function detBg(rank) {
  const p = new Pix(W, H);
  p.rect(0, 0, W, H, 'bg');
  // distant street at the alley's end: a sliver of skyline + glow
  p.rect(60, 10, 60, 80, 'panel'); p.dither(60, 10, 60, 80, 'bg', 0.4);
  p.rect(80, 50, 3, 3, 'amber'); p.rect(96, 42, 2, 2, 'amber');
  // brick walls converging
  bricks(p, 0, 0, 60, GROUND); bricks(p, 120, 0, 60, GROUND);
  p.dither(0, 0, 60, GROUND, 'bg', 0.25); p.dither(120, 0, 60, GROUND, 'bg', 0.25);
  // fire escape on the left wall: platforms, rails, ladders
  for (const y of [22, 52]) {
    p.hline(4, y, 50, 'muted'); p.hline(4, y - 8, 50, 'border');
    for (let x = 4; x <= 54; x += 5) p.vline(x, y - 8, 8, 'border');
    p.line(14, y + 1, 40, y + 28 > GROUND ? GROUND : y + 28, 'muted');
  }
  p.rect(10, 26, 16, 18, 'bg'); p.rect(11, 27, 14, 16, 'panel'); p.vline(18, 27, 16, 'border'); // window
  // door with a lamp above it on the right wall
  p.rect(140, 56, 20, GROUND - 56, 'panel'); p.rect(142, 58, 16, GROUND - 58, 'bg'); p.set(155, 80, 'muted');
  p.rect(146, 48, 8, 2, 'border');
  // dumpster + trash bags
  p.rect(100, 84, 26, 16, 'border'); p.hline(98, 84, 30, 'muted'); p.rect(103, 88, 20, 2, 'panel');
  p.ellipse(130, 96, 5, 4, 'panel'); p.ellipse(127, 97, 4, 3, 'border');
  // wet ground with puddles
  p.rect(0, GROUND, W, H - GROUND, 'panel'); p.dither(0, GROUND, W, H - GROUND, 'bg', 0.4);
  p.ellipse(40, 110, 14, 2, 'border'); p.ellipse(130, 112, 18, 2, 'border');
  return p;
}
function detFrame(bg, rank, t) {
  const p = bg.clone();
  const on = flickerOn(t, 3) && (t % 11 !== 2);
  p.rect(148, 50, 4, 2, on ? 'amber' : 'muted');
  if (on) {
    for (let y = 52; y < GROUND; y++) { const half = Math.floor((y - 50) * 0.5); p.light(150 - half, y, half * 2, 1, 0.7 - (y - 52) * 0.006); }
    p.light(132, GROUND, 40, 6, 0.9, 0.15); p.light(116, 110, 30, 3, 0.9, 0.3);
  }
  p.blit(sprite(rank), 62, GROUND - 62);
  rain(p, t, { count: 60, seed: 5 });
  return p;
}

// ---------------- Scene 4: Homicide Detective — interrogation room ----------------
function homBg(rank) {
  const p = new Pix(W, H);
  p.rect(0, 0, W, H, 'bg');
  // back wall barely visible
  p.rect(0, 0, W, 86, 'panel'); p.dither(0, 0, W, 86, 'bg', 0.6);
  // case board with red string (behind, left)
  p.rect(8, 18, 46, 30, 'border'); p.rect(9, 19, 44, 28, 'panel');
  const pins = [[12, 22], [30, 21], [44, 24], [16, 36], [36, 37], [24, 29]];
  pins.forEach(([x, y], i) => { p.rect(x, y, 6, 5, i % 2 ? 'text' : 'muted'); p.rect(x + 1, y + 1, 4, 2, i % 2 ? 'muted' : 'border'); p.set(x + 3, y, 'red'); });
  [[0, 5], [5, 1], [1, 2], [5, 3], [3, 4], [4, 2]].forEach(([a, b]) => p.line(pins[a][0] + 3, pins[a][1], pins[b][0] + 3, pins[b][1], 'red'));
  p.dither(8, 18, 46, 30, 'bg', 0.35);
  // one-way mirror on the right wall
  p.rect(128, 16, 46, 30, 'border'); p.rect(130, 18, 42, 26, 'bg'); p.line(134, 40, 146, 22, 'panel');
  // floor
  p.rect(0, 86, W, H - 86, 'bg'); p.dither(0, 86, W, H - 86, 'panel', 0.25);
  return p;
}
const SWAY = [-2, 0, 2, 0]; // bulb sways slightly (3 positions)
export function bulbX(t) { return 90 + SWAY[Math.floor(t / 3) % 4]; }
function homFrame(bg, rank, t) {
  const p = bg.clone();
  const bx = bulbX(t);
  // cone of light from the bulb, centered on the table
  for (let y = 18; y < 112; y++) {
    const half = Math.floor((y - 14) * 0.62);
    p.light(bx - half, y, half * 2 + 1, 1, 0.55);
    p.light(bx - Math.floor(half * 0.5), y, Math.floor(half) + 1, 1, 0.5);
  }
  // detective (left) and suspect (right) on either side of the table
  p.blit(sprite(rank), 32, 30);
  p.blit(suspect(), 86, 30);
  // table
  p.rect(40, 82, 100, 3, 'muted'); p.hline(40, 82, 100, 'text'); p.rect(42, 85, 96, 4, 'border');
  p.rect(46, 89, 3, 22, 'border'); p.rect(131, 89, 3, 22, 'border');
  p.hline(bx - 22, 82, 44, 'amber'); p.hline(bx - 14, 82, 28, 'text');
  // case file on the table (amber folder, photo, red tab)
  p.rect(78, 79, 22, 4, 'amber'); p.hline(78, 79, 22, 'text'); p.rect(82, 78, 8, 2, 'text'); p.set(99, 79, 'red');
  // cord + bulb (sways)
  p.line(90, 0, bx, 12, 'muted');
  p.rect(bx - 1, 12, 3, 2, 'border'); p.rect(bx - 2, 14, 5, 4, 'text'); p.set(bx, 15, 'amber'); p.rect(bx - 1, 18, 3, 1, 'amber');
  // heavy darkness at the edges
  p.dither(0, 0, 20, H, 'bg', 0.6); p.dither(W - 20, 0, 20, H, 'bg', 0.6);
  return p;
}

export const SCENES = [
  { name: 'Street corner', bg: rookieBg, frame: rookieFrame },
  { name: 'Patrol car', bg: copBg, frame: copFrame },
  { name: 'Rainy alley', bg: detBg, frame: detFrame },
  { name: 'Interrogation room', bg: homBg, frame: homFrame },
];
// Returns frame(t) for a rank's scene, with the background cached.
export function sceneFor(rank) {
  const s = SCENES[Math.max(0, Math.min(3, rank))];
  const bg = s.bg(rank);
  return t => s.frame(bg, rank, t);
}
