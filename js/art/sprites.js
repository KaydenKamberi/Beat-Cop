// PRD 4.2 — 64x64 character sprites for the four ranks, drawn in code.
// Light comes from the upper left (the lamp): a shading pass lightens left edges and darkens right edges,
// then a 1px outline keeps every silhouette readable on the dark scenes.
import { Pix } from './pixel.js';

const RAMP = ['bg', 'panel', 'border', 'muted', 'text'];
const lighter = c => { const i = RAMP.indexOf(c); return i < 0 || i >= RAMP.length - 1 ? c : RAMP[i + 1]; };
const darker = c => { const i = RAMP.indexOf(c); return i <= 0 ? c : RAMP[i - 1]; };

export const RANKS = ['Rookie', 'Cop', 'Detective', 'Homicide Detective'];

// Edge shading on a layer: left edges catch lamp light, right edges fall into shadow.
function shade(p, skip = new Set(['text', 'amber', 'red'])) {
  const src = p.clone();
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const c = src.get(x, y); if (!c || skip.has(c)) continue;
    if (!src.get(x - 1, y)) { if (c !== 'muted') p.set(x, y, lighter(c)); }
    else if (!src.get(x + 1, y) || !src.get(x + 2, y)) p.set(x, y, darker(c));
  }
  return p;
}

function head(p, { hair = 'panel', hat = null } = {}) {
  // face
  p.rows([[12, 28, 35], [13, 27, 36], [14, 27, 36], [15, 27, 36], [16, 27, 36], [17, 27, 36], [18, 27, 36], [19, 27, 36], [20, 28, 35], [21, 29, 34]], 'text');
  p.rect(35, 13, 2, 7, 'muted'); p.set(34, 19, 'muted').set(34, 20, 'muted').set(33, 21, 'muted').set(34, 21, 'muted'); // shadow side
  p.set(26, 16, 'text').set(26, 17, 'text').set(37, 16, 'muted').set(37, 17, 'muted');   // ears
  p.set(29, 16, 'bg').set(33, 16, 'bg');                                                  // eyes
  p.hline(28, 15, 3, 'border').hline(32, 15, 3, 'border');                               // brows
  p.set(31, 18, 'muted').set(31, 17, 'muted');                                           // nose
  p.hline(30, 20, 3, 'muted');                                                            // mouth
  p.rect(30, 22, 4, 2, 'muted');                                                          // neck
  if (!hat) {
    p.rows([[8, 29, 34], [9, 27, 36], [10, 26, 37], [11, 26, 37], [12, 26, 28], [12, 35, 37], [13, 26, 27], [13, 36, 37], [14, 26, 26]], hair);
    p.hline(29, 9, 4, 'border'); p.hline(28, 10, 3, 'border');                             // hair shine
  }
}

function legs(p, pants = 'border', top = 41, shoe = 'panel') {
  p.rect(25, top, 7, 59 - top, pants); p.rect(32, top, 7, 59 - top, pants);
  p.vline(31, top + 5, 59 - top - 5, 'bg');                                               // gap between legs
  p.vline(32, top + 5, 59 - top - 5, darker(pants));
  // shoes
  p.rows([[59, 24, 31], [60, 23, 31], [61, 23, 31]], shoe); p.rows([[59, 32, 39], [60, 32, 40], [61, 32, 40]], shoe);
  p.hline(24, 59, 3, 'muted'); p.hline(33, 59, 3, 'muted');
}

function torso(p, c, { waist = 41, coat = false } = {}) {
  p.rows([[24, 27, 36], [25, 24, 39], [26, 22, 41], [27, 21, 42]], c);
  for (let y = 28; y < waist; y++) p.hline(23, y, 18, c);
  // arms (slightly flared), separated from the torso by a shadow line
  for (let y = 28; y < 44; y++) { const o = y > 36 ? 1 : 0; p.hline(20 - o, y, 3, c); p.hline(41 + o, y, 3, c); }
  for (let y = 29; y < 41; y++) { p.set(23, y, darker(c)); p.set(40, y, darker(c)); }
  // hands
  p.rect(19, 44, 3, 3, 'text'); p.rect(42, 44, 3, 3, 'muted'); p.set(19, 46, 'muted'); p.set(44, 46, 'border');
}

export function rookie() {
  const p = new Pix(64, 64);
  legs(p, 'border');
  torso(p, 'muted');
  p.rows([[24, 29, 34], [25, 30, 33], [26, 31, 32]], 'text');                           // open collar
  p.vline(31, 27, 13, 'border'); [29, 33, 37].forEach(y => p.set(32, y, 'text'));         // placket + buttons
  p.rect(24, 30, 5, 4, 'border'); p.hline(24, 30, 5, 'muted');                           // pocket
  p.rect(35, 30, 5, 4, 'border'); p.hline(35, 30, 5, 'muted');
  p.hline(22, 40, 20, 'panel'); p.rect(30, 40, 4, 1, 'muted');                           // plain belt
  head(p, { hair: 'panel' });
  return finish(p);
}

export function cop() {
  const p = new Pix(64, 64);
  legs(p, 'border', 41, 'bg');
  torso(p, 'border');
  p.rows([[24, 29, 34], [25, 30, 33]], 'panel'); p.set(31, 25, 'muted').set(32, 25, 'muted'); // collar + tie
  p.vline(31, 26, 14, 'panel'); p.vline(32, 26, 14, 'panel');
  p.rect(22, 25, 4, 2, 'muted'); p.rect(38, 25, 4, 2, 'muted');                         // epaulettes
  p.rect(19, 29, 3, 3, 'muted'); p.set(20, 30, 'amber');                                 // shoulder patch
  p.rows([[29, 25, 28], [30, 25, 28], [31, 26, 27]], 'amber'); p.set(25, 29, 'text');  // chest badge (glint)
  p.rect(35, 30, 4, 1, 'muted');                                                         // name tag
  p.rect(22, 40, 20, 2, 'bg'); p.rect(30, 40, 4, 2, 'amber'); p.set(30, 40, 'text');  // duty belt + buckle
  p.rect(23, 41, 3, 4, 'bg'); p.rect(38, 41, 4, 5, 'bg'); p.set(39, 42, 'muted');        // holster / radio
  head(p, { hat: true });
  // patrol cap
  p.rows([[7, 28, 35], [8, 26, 37], [9, 25, 38], [10, 25, 38], [11, 25, 38]], 'panel');
  p.hline(25, 11, 14, 'border'); p.hline(27, 8, 6, 'border');
  p.rows([[12, 24, 39], [13, 25, 33]], 'bg');                                            // visor
  p.rect(30, 9, 3, 2, 'amber'); p.set(30, 9, 'text');                                    // cap badge
  return finish(p);
}

export function detective() {
  const p = new Pix(64, 64);
  legs(p, 'panel', 50, 'bg');
  // trench coat to the knees
  torso(p, 'muted', { waist: 52 });
  for (let y = 41; y < 53; y++) p.hline(21 - Math.floor((y - 41) / 4), y, 22 + 2 * Math.floor((y - 41) / 4), 'muted');
  p.rows([[24, 28, 35], [25, 29, 34], [26, 30, 33], [27, 30, 33], [28, 31, 32]], 'panel');  // shirt V
  p.set(31, 26, 'red').set(32, 26, 'red').set(31, 27, 'red').set(32, 28, 'red');           // tie
  p.line(27, 25, 31, 37, 'border'); p.line(36, 25, 32, 37, 'border');                       // lapels
  p.line(26, 25, 30, 38, 'muted');
  p.vline(32, 37, 16, 'border');                                                             // coat opening
  p.hline(21, 40, 22, 'border'); p.rect(30, 40, 4, 1, 'amber');                             // belt + buckle
  [43, 47].forEach(y => { p.set(29, y, 'border'); p.set(35, y, 'border'); });               // buttons
  p.rect(24, 43, 4, 1, 'border'); p.rect(37, 43, 4, 1, 'border');                           // pocket flaps
  head(p, { hat: true });
  // fedora
  p.rows([[6, 28, 35], [7, 27, 36], [8, 27, 36], [9, 27, 36], [10, 27, 36]], 'panel');
  p.set(31, 6, 'bg').set(32, 6, 'bg');                                                       // crease
  p.hline(27, 10, 10, 'border'); p.hline(27, 11, 10, 'bg');                                // band
  p.rows([[12, 22, 41], [13, 23, 26], [13, 37, 40]], 'panel'); p.hline(22, 12, 6, 'border');
  p.set(28, 10, 'amber');                                                                    // lamp glint on band
  return finish(p);
}

export function homicide() {
  const p = new Pix(64, 64);
  legs(p, 'bg', 54, 'bg');
  // dark long coat, collar up
  torso(p, 'panel', { waist: 56 });
  for (let y = 41; y < 57; y++) p.hline(21 - Math.floor((y - 41) / 4), y, 22 + 2 * Math.floor((y - 41) / 4), 'panel');
  p.rows([[21, 25, 27], [22, 24, 27], [23, 24, 28], [21, 36, 38], [22, 36, 39], [23, 35, 39]], 'border'); // turned-up collar
  p.rows([[24, 29, 34], [25, 30, 33], [26, 30, 33], [27, 31, 32]], 'muted');               // shirt
  p.set(31, 25, 'bg').set(32, 25, 'bg').vline(31, 26, 3, 'bg');                             // black tie
  p.line(28, 25, 31, 38, 'border'); p.line(35, 25, 32, 38, 'border');
  p.vline(32, 38, 18, 'bg');
  p.hline(22, 41, 20, 'bg');                                                                 // belt
  p.rows([[41, 34, 37], [42, 34, 37], [43, 35, 36]], 'amber'); p.set(34, 41, 'text');      // gold badge on belt
  // case folder under the left arm
  p.rect(14, 33, 10, 8, 'muted'); p.rect(15, 34, 8, 6, 'text'); p.hline(15, 36, 6, 'muted'); p.hline(15, 38, 5, 'muted');
  p.rect(14, 32, 3, 1, 'red');                                                               // red tab
  p.rect(19, 30, 3, 12, 'panel'); p.vline(21, 30, 12, 'border');                             // arm over folder
  head(p, { hat: true });
  // darker hat
  p.rows([[6, 28, 35], [7, 27, 36], [8, 27, 36], [9, 27, 36], [10, 27, 36]], 'bg');
  p.hline(27, 10, 10, 'red');
  p.rows([[11, 21, 42], [12, 22, 41]], 'bg'); p.hline(22, 11, 5, 'panel');
  p.hline(28, 13, 8, 'border');                                                               // hat shadow over eyes
  return finish(p);
}

// Suspect for the interrogation room: black-and-white striped shirt, black beanie.
export function suspect() {
  const p = new Pix(64, 64);
  torso(p, 'text');
  for (let y = 24; y < 47; y += 3) { p.hline(19, y, 26, 'bg'); }
  // restore hands
  p.rect(19, 44, 3, 3, 'text'); p.rect(42, 44, 3, 3, 'muted');
  head(p, { hat: true });
  p.rows([[7, 28, 35], [8, 26, 37], [9, 26, 37], [10, 26, 37], [11, 26, 37], [12, 26, 37]], 'panel'); // black beanie
  p.hline(26, 12, 12, 'border'); p.hline(26, 11, 12, 'border'); p.hline(28, 8, 4, 'border'); p.vline(27, 9, 2, 'border');
  p.set(29, 17, 'muted').set(33, 17, 'muted');                                                   // tired eyes
  p.hline(30, 20, 3, 'bg');
  return finish(p, false);
}

function finish(p, doShade = true) { if (doShade) shade(p); return p.outline('bg'); }

export const SPRITES = [rookie, cop, detective, homicide];
const cache = {};
export function sprite(rank) { return cache[rank] || (cache[rank] = SPRITES[Math.max(0, Math.min(3, rank))]()); }
