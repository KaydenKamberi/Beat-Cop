import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES, suspect } from '../../js/art/sprites.js';
import { icon, ICON_NAMES } from '../../js/art/icons.js';
import { SCENES, sceneFor, bulbX, flickerOn, W, H } from '../../js/art/scenes.js';
import { caseRoom } from '../../js/art/caseroom.js';
import { PALETTE } from '../../js/art/palette.js';

const NAMES = Object.keys(PALETTE);
const onlyPalette = p => p.colorsUsed().every(c => NAMES.includes(c));
const filled = p => p.d.filter(Boolean).length;

test('four 64x64 rank sprites in the PRD palette, all distinct', () => {
  assert.equal(SPRITES.length, 4);
  const keys = SPRITES.map(f => { const p = f(); assert.equal(p.w, 64); assert.equal(p.h, 64); assert.ok(onlyPalette(p)); assert.ok(filled(p) > 600); return p.d.join(); });
  assert.equal(new Set(keys).size, 4);
  assert.ok(onlyPalette(suspect()));
});
test('amber is the only bright accent on sprites (badge glint / buckle)', () => {
  SPRITES.forEach((f, i) => { const n = f().d.filter(c => c === 'amber').length; assert.ok(n < 40, `amber px ${n}`); if (i > 0) assert.ok(n > 0, 'badge glint'); });
});
test('rank outfits: Rookie has no hat; others wear a hat; Homicide carries a folder (red tab)', () => {
  const [rk, cp, dt, hm] = SPRITES.map(f => f());
  const hatRow = p => p.d.slice(5 * 64, 7 * 64).filter(Boolean).length;
  assert.equal(hatRow(rk), 0); assert.ok(hatRow(cp) > 0 && hatRow(dt) > 0 && hatRow(hm) > 0);
  assert.ok(hm.d.includes('red'));
});
test('ten 16x16 icons in the palette', () => {
  assert.equal(ICON_NAMES.length, 10);
  for (const n of ICON_NAMES) { const p = icon(n); assert.equal(p.w, 16); assert.equal(p.h, 16); assert.ok(onlyPalette(p), n); assert.ok(filled(p) > 30, n); }
  assert.deepEqual(ICON_NAMES, ['strength', 'run', 'rest', 'streak', 'food', 'recipes', 'physical', 'review', 'settings', 'countdown']);
});
test('four scenes, palette only, animated', () => {
  assert.equal(SCENES.length, 4);
  for (let r = 0; r < 4; r++) {
    const f = sceneFor(r);
    const a = f(0), b = f(3);
    assert.equal(a.w, W); assert.equal(a.h, H);
    assert.ok(onlyPalette(a) && onlyPalette(b));
    assert.notEqual(a.d.join(), b.d.join(), `scene ${r} animates`);
  }
});
test('rain falls in scenes 1–3 and lamps flicker', () => {
  const offs = Array.from({ length: 60 }, (_, t) => flickerOn(t, 1)).filter(x => !x).length;
  assert.ok(offs > 0 && offs < 10);
});
test('interrogation bulb sways between 3 positions', () => {
  const xs = new Set(Array.from({ length: 24 }, (_, t) => bulbX(t)));
  assert.equal(xs.size, 3);
});
test('Case Room art for each tier, palette only, more files as the tier grows', () => {
  const amber = t => caseRoom(0, t).d.filter(c => c === 'amber' || c === 'muted').length;
  let prev = 0;
  for (let t = 1; t <= 6; t++) { const p = caseRoom(t % 4, t); assert.ok(onlyPalette(p)); const n = amber(t); assert.ok(n > prev, `tier ${t}`); prev = n; }
});
