import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, load, save, exportJSON, importJSON, setPullupBar, hasPullupBlock, KEY } from '../../js/logic/store.js';

class Mem { constructor() { this.m = {}; } getItem(k) { return k in this.m ? this.m[k] : null; } setItem(k, v) { this.m[k] = String(v); } }

test('save/load round-trips through storage', () => {
  const s = new Mem(); const st = defaultState();
  st.workouts['2026-12-21'] = { type: 'A', closed: true }; st.profile.weightLb = 160;
  save(st, s);
  assert.ok(s.getItem(KEY));
  assert.deepEqual(load(s), st);
});
test('load with empty or corrupt storage gives defaults', () => {
  const s = new Mem(); assert.deepEqual(load(s), defaultState());
  s.setItem(KEY, '{bad json'); assert.deepEqual(load(s), defaultState());
});
test('JSON export then import restores identical data', () => {
  const st = defaultState();
  st.workouts['2026-12-23'] = { type: 'B', closed: true, exercises: [{ id: 'push', sets: [{ target: 3, actual: 4, done: true }] }] };
  st.food['2026-12-23'] = { checklist: { b: true }, entries: [{ name: 'Eggs', protein: 18, cal: 210 }] };
  st.reviews.push({ date: '2027-01-17', pushups: 9 }); st.rank = 1;
  setPullupBar(st, true, '2026-12-21');
  const back = importJSON(exportJSON(st));
  assert.deepEqual(back, st);
});
test('import rejects non-backup files', () => {
  assert.throws(() => importJSON('{"hello":1}'));
  assert.throws(() => importJSON('nope'));
});
test('pull-up toggle adds the block from the next strength day only', () => {
  const st = defaultState();
  setPullupBar(st, true, '2026-12-21'); // Monday (a strength day) — today's workout is not changed
  assert.equal(hasPullupBlock(st, '2026-12-21'), false);
  assert.equal(hasPullupBlock(st, '2026-12-22'), false);
  assert.equal(hasPullupBlock(st, '2026-12-23'), true);
  assert.equal(hasPullupBlock(st, '2027-03-01'), true);
});
test('turning it off removes the block from that day on; past stays', () => {
  const st = defaultState();
  setPullupBar(st, true, '2026-12-21');
  setPullupBar(st, false, '2027-01-04');
  assert.equal(hasPullupBlock(st, '2026-12-30'), true);
  assert.equal(hasPullupBlock(st, '2027-01-04'), false);
  assert.equal(hasPullupBlock(st, '2027-01-06'), false);
  setPullupBar(st, true, '2027-01-06'); // Wed -> from Fri
  assert.equal(hasPullupBlock(st, '2027-01-06'), false);
  assert.equal(hasPullupBlock(st, '2027-01-08'), true);
});
test('toggle on then off before it starts never adds the block', () => {
  const st = defaultState();
  setPullupBar(st, true, '2026-12-21'); setPullupBar(st, false, '2026-12-21');
  assert.equal(hasPullupBlock(st, '2026-12-23'), false);
});
