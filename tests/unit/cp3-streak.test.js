import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStreak, roomTier, nextTier } from '../../js/logic/streak.js';
import { addDays } from '../../js/logic/dates.js';
import { dayInfo } from '../../js/logic/schedule.js';

const close = (w, ...dates) => { for (const d of dates) w[d] = { closed: true }; return w; };
// log every workout day from Dec 21 up to (not incl.) `until`
function logAll(until, skip = []) { const w = {}; for (let d = '2026-12-21'; d < until; d = addDays(d, 1)) if (dayInfo(d).isWorkout && !skip.includes(d)) w[d] = { closed: true }; return w; }

test('logged workout day: +1', () => {
  assert.equal(computeStreak({}, '2026-12-21').current, 0);
  assert.equal(computeStreak(close({}, '2026-12-21'), '2026-12-21').current, 1);
  assert.equal(computeStreak(close({}, '2026-12-21', '2026-12-22'), '2026-12-22').current, 2);
});
test('today not yet logged does not break the streak until midnight', () => {
  const w = close({}, '2026-12-21');
  assert.equal(computeStreak(w, '2026-12-22').current, 1);
});
test('missed workout day resets to 0 (even if made up next day)', () => {
  const w = close({}, '2026-12-21', '2026-12-23'); // missed Tue run
  assert.equal(computeStreak(w, '2026-12-23').current, 1);
  assert.equal(computeStreak(close({}, '2026-12-21'), '2026-12-23').current, 0);
  assert.equal(computeStreak(w, '2026-12-23').best, 1);
});
test('rest days never change it', () => {
  const w = close({}, '2026-12-21', '2026-12-22', '2026-12-23');
  assert.equal(computeStreak(w, '2026-12-24').current, 3); // Thu rest
  assert.equal(computeStreak(w, '2026-12-25').current, 3); // Fri not yet logged
  close(w, '2026-12-25', '2026-12-26');
  assert.equal(computeStreak(w, '2026-12-27').current, 5); // Sun rest
  assert.equal(computeStreak(w, '2026-12-28').current, 5);
  // logging something on a rest day does not add
  close(w, '2026-12-24');
  assert.equal(computeStreak(w, '2026-12-28').current, 5);
});
test('food never changes it', () => {
  const w = close({}, '2026-12-21');
  const st = { workouts: w, food: { '2026-12-22': { entries: [{ protein: 200 }] } } };
  assert.equal(computeStreak(st.workouts, '2026-12-23').current, 0);
});
test('best streak survives a break', () => {
  const w = logAll('2027-01-05', ['2026-12-30']);
  const r = computeStreak(w, '2027-01-05');
  assert.ok(r.best >= 5); assert.ok(r.current < r.best);
});
test('long streaks over simulated months', () => {
  const r = computeStreak(logAll('2027-06-01'), '2027-05-31');
  assert.equal(r.current, r.best);
  assert.ok(r.current > 90);
});
test('Case Room tier for 1, 7, 14, 30, 60 and 90 days', () => {
  assert.deepEqual([0, 1, 6, 7, 13, 14, 29, 30, 59, 60, 89, 90, 200].map(n => roomTier(n).tier), [1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  assert.equal(nextTier(1).min, 7); assert.equal(nextTier(95), null);
});
