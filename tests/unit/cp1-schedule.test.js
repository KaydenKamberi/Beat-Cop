import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayInfo, weekNumber, nextStrengthDay, blockRange } from '../../js/logic/schedule.js';
import { addDays, diffDays } from '../../js/logic/dates.js';

test('Week 1 Day 1 is Monday Dec 21 2026, Strength A', () => {
  const d = dayInfo('2026-12-21');
  assert.equal(d.week, 1); assert.equal(d.type, 'A'); assert.equal(d.phase.n, 1); assert.equal(d.weekInBlock, 1);
});
test('days before the start are "pre" and not workouts', () => {
  assert.equal(dayInfo('2026-12-20').type, 'pre'); assert.equal(dayInfo('2026-12-20').isWorkout, false);
  assert.equal(weekNumber('2026-01-01'), 0);
});
test('weekly schedule Mon..Sun = A, Run, B, Rest, A, Run, Rest', () => {
  const types = Array.from({ length: 7 }, (_, i) => dayInfo(addDays('2026-12-21', i)).type);
  assert.deepEqual(types, ['A', 'run', 'B', 'rest', 'A', 'run', 'rest']);
  // same pattern many weeks later
  const later = Array.from({ length: 7 }, (_, i) => dayInfo(addDays('2027-05-03', i)).type);
  assert.deepEqual(later, ['A', 'run', 'B', 'rest', 'A', 'run', 'rest']);
});
test('week numbers and phases map correctly', () => {
  const cases = [
    ['2026-12-27', 1, 1], ['2026-12-28', 2, 1], ['2027-01-17', 4, 1], ['2027-01-18', 5, 2],
    ['2027-02-14', 8, 2], ['2027-02-15', 9, 3], ['2027-04-11', 16, 3], ['2027-04-12', 17, 4], ['2027-06-03', 24, 4],
  ];
  for (const [date, week, phase] of cases) {
    const d = dayInfo(date);
    assert.equal(d.week, week, date); assert.equal(d.phase.n, phase, date);
  }
});
test('week 4 of every block is the light week', () => {
  assert.equal(dayInfo('2027-01-11').lightWeek, true);   // week 4
  assert.equal(dayInfo('2027-01-18').lightWeek, false);  // week 5
  assert.equal(dayInfo('2027-02-08').lightWeek, true);   // week 8
  assert.equal(dayInfo('2027-02-08').block, 2);
});
test('dates survive daylight-saving changes (Mar 14 2027)', () => {
  assert.equal(diffDays('2027-03-13', '2027-03-15'), 2);
  assert.equal(dayInfo('2027-03-15').type, 'A');
  assert.equal(dayInfo('2027-11-08').type, 'A');
});
test('every date for two years maps to the weekday plan', () => {
  const plan = ['A', 'run', 'B', 'rest', 'A', 'run', 'rest'];
  for (let i = 0; i < 730; i++) assert.equal(dayInfo(addDays('2026-12-21', i)).type, plan[i % 7]);
});
test('nextStrengthDay is strictly after the date', () => {
  assert.equal(nextStrengthDay('2026-12-21'), '2026-12-23'); // Mon -> Wed
  assert.equal(nextStrengthDay('2026-12-22'), '2026-12-23'); // Tue -> Wed
  assert.equal(nextStrengthDay('2026-12-23'), '2026-12-25'); // Wed -> Fri
  assert.equal(nextStrengthDay('2026-12-25'), '2026-12-28'); // Fri -> Mon
  assert.equal(nextStrengthDay('2026-12-10'), '2026-12-21'); // before start -> Day 1
});
test('block ranges', () => {
  assert.deepEqual(blockRange(1), { start: '2026-12-21', end: '2027-01-17', reviewWeekStart: '2027-01-11' });
});
