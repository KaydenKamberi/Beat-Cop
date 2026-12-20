import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, setPullupBar } from '../../js/logic/store.js';
import { buildWorkout, closeWorkout, progressSlot, slotState, setCount, runPlan, applyReviewTargets, allSetsDone, LADDERS } from '../../js/logic/workouts.js';
import { dayInfo } from '../../js/logic/schedule.js';

const names = w => w.exercises.map(e => e.name);
const done = (w, fn = s => s.target) => { for (const e of w.exercises) for (const s of e.sets) { s.done = true; s.actual = fn(s, e); } return w; };

test('Strength A day 1 matches the PRD', () => {
  const w = buildWorkout(defaultState(), '2026-12-21');
  assert.equal(w.type, 'A');
  assert.deepEqual(names(w), ['5-minute warm-up', 'High incline push-up', 'Bodyweight squat (slow)', 'Wall sit', 'Plank']);
  const t = w.exercises.slice(1).map(e => [e.sets.length, e.sets[0].target]);
  assert.deepEqual(t, [[3, 8], [3, 12], [3, 15], [3, 30]]);
});
test('Strength B matches the PRD', () => {
  const w = buildWorkout(defaultState(), '2026-12-23');
  assert.deepEqual(names(w).slice(1), ['Negative push-up (slow lower)', 'Lunges', 'Glute bridge', 'Sit-ups', 'Jumping jacks']);
  assert.deepEqual(w.exercises.slice(1).map(e => e.sets[0].target), [3, 6, 12, 15, 30]);
  assert.ok(w.exercises.slice(1).every(e => e.sets.length === 3));
});
test('rest days have no exercises; every workout starts with a warm-up', () => {
  assert.equal(buildWorkout(defaultState(), '2026-12-24').exercises.length, 0);
  for (const d of ['2026-12-21', '2026-12-22', '2026-12-23']) assert.equal(buildWorkout(defaultState(), d).exercises[0].slot, 'warmup');
});
test('pull-up block appears only when the switch is on, from the next strength day', () => {
  const st = defaultState();
  setPullupBar(st, true, '2026-12-21');
  assert.ok(!names(buildWorkout(st, '2026-12-21')).includes('Negative pull-up'));
  const w = buildWorkout(st, '2026-12-23');
  assert.deepEqual(names(w).slice(-3), ['Dead hang (max)', 'Negative pull-up', 'Scapular pulls']);
  assert.ok(names(buildWorkout(st, '2026-12-25')).includes('Negative pull-up'));
  assert.ok(!names(buildWorkout(st, '2026-12-22')).includes('Negative pull-up')); // run day
});
test('run plan: weeks 1-2, 3-4, then continuous mile building up to 2 miles', () => {
  assert.deepEqual([runPlan(1).run, runPlan(1).walk, runPlan(1).rounds], [3, 1, 4]);
  assert.deepEqual([runPlan(3).run, runPlan(3).walk, runPlan(3).rounds], [5, 1, 3]);
  assert.equal(runPlan(5).miles, 1); assert.equal(runPlan(6).miles, 1);
  assert.equal(runPlan(7).miles, 1.25); assert.equal(runPlan(9).miles, 1.5); assert.equal(runPlan(13).miles, 2); assert.equal(runPlan(30).miles, 2);
  assert.ok(runPlan(15).timedMile);
  const w = buildWorkout(defaultState(), '2026-12-22');
  assert.equal(w.exercises[1].sets.length, 4);
});
test('phase set counts and lighter week 4', () => {
  const st = defaultState();
  assert.equal(setCount('push', dayInfo('2026-12-21')), 3);
  assert.equal(setCount('push', dayInfo('2027-01-11')), 2);          // week 4 light
  assert.equal(setCount('push', dayInfo('2027-01-18')), 4);          // phase 2
  assert.equal(setCount('squat', dayInfo('2027-01-18')), 4);
  assert.equal(setCount('wallsit', dayInfo('2027-01-18')), 3);       // not push/pull/squat
  assert.equal(setCount('push', dayInfo('2027-02-08')), 3);          // phase 2 light week
  const wk4 = buildWorkout(st, '2027-01-11');
  assert.ok(wk4.exercises.slice(1).every(e => e.sets.length === 2));
  // phase 3 adds a fourth exercise
  assert.ok(names(buildWorkout(st, '2027-02-15')).includes('Dips between chairs'));
  assert.ok(names(buildWorkout(st, '2027-02-17')).includes('Hollow hold'));
  setPullupBar(st, true, '2027-02-15');
  assert.ok(names(buildWorkout(st, '2027-02-17')).includes('Hanging knee raises'));
  // phase 4: circuits on run days, timed tests on Saturday
  assert.ok(names(buildWorkout(st, '2027-04-13')).includes('Conditioning circuit'));
  const sat = names(buildWorkout(st, '2027-04-17'));
  assert.ok(sat.includes('Timed test: push-ups in 1 minute') && sat.includes('Timed test: sit-ups in 1 minute'));
});
test('rep range: aim for one more rep than last time', () => {
  const st = defaultState();
  progressSlot(st, 'push', [8, 8, 8]);
  assert.equal(slotState(st, 'push').target, 9);
  progressSlot(st, 'push', [10, 9, 9]);
  assert.equal(slotState(st, 'push').target, 10);
  progressSlot(st, 'push', [12, 12, 12]);
  assert.equal(slotState(st, 'push').target, 12); // clamped to the top
});
test('ladder step-up after top of range in 2 sessions in a row', () => {
  const st = defaultState();
  assert.equal(progressSlot(st, 'push', [12, 12, 12]).change, 'target');
  assert.equal(slotState(st, 'push').step, 0);
  const r = progressSlot(st, 'push', [12, 12, 12]);
  assert.equal(r.change, 'up'); assert.equal(r.name, 'Low incline push-up');
  const p = slotState(st, 'push');
  assert.equal(p.step, 1); assert.equal(p.target, 8); // reset to bottom of range
});
test('top streak must be consecutive', () => {
  const st = defaultState();
  progressSlot(st, 'squat', [20, 20, 20]); progressSlot(st, 'squat', [20, 19, 20]); progressSlot(st, 'squat', [20, 20, 20]);
  assert.equal(slotState(st, 'squat').step, 0);
  progressSlot(st, 'squat', [20, 20, 20]);
  assert.equal(slotState(st, 'squat').step, 1);
});
test('step back after missing the bottom of the range on a new step twice', () => {
  const st = defaultState();
  progressSlot(st, 'push', [12, 12, 12]); progressSlot(st, 'push', [12, 12, 12]); // -> step 1
  progressSlot(st, 'push', [6, 5, 5]);
  assert.equal(slotState(st, 'push').step, 1);
  const r = progressSlot(st, 'push', [7, 6, 5]);
  assert.equal(r.change, 'back');
  assert.equal(slotState(st, 'push').step, 0);
});
test('a good session on a new step stops the step-back count', () => {
  const st = defaultState();
  progressSlot(st, 'push', [12, 12, 12]); progressSlot(st, 'push', [12, 12, 12]);
  progressSlot(st, 'push', [6, 5, 5]); progressSlot(st, 'push', [8, 8, 8]); progressSlot(st, 'push', [6, 6, 6]); progressSlot(st, 'push', [6, 6, 6]);
  assert.equal(slotState(st, 'push').step, 1);
});
test('wall sit has no variations: time range increases', () => {
  const st = defaultState();
  progressSlot(st, 'wallsit', [45, 45, 45]); const r = progressSlot(st, 'wallsit', [50, 45, 46]);
  assert.equal(r.change, 'grow'); assert.deepEqual(slotState(st, 'wallsit').range, [30, 60]); assert.equal(slotState(st, 'wallsit').target, 30);
});
test('bar-only core steps need the pull-up bar', () => {
  const st = defaultState();
  const p = slotState(st, 'core'); p.step = 2; p.range = [...LADDERS.core[2].range];
  progressSlot(st, 'core', [40, 40, 40]); progressSlot(st, 'core', [40, 40, 40]);
  assert.equal(p.step, 2);
  progressSlot(st, 'core', [p.range[1], p.range[1], p.range[1]], { hasBar: true }); progressSlot(st, 'core', [p.range[1], p.range[1], p.range[1]], { hasBar: true });
  assert.equal(p.step, 3);
});
test('closing a workout runs progression and later workouts use the new targets', () => {
  const st = defaultState();
  const w = done(buildWorkout(st, '2026-12-21'), (s) => s.target);
  assert.ok(allSetsDone(w));
  closeWorkout(st, w);
  assert.equal(st.workouts['2026-12-21'].closed, true);
  assert.equal(buildWorkout(st, '2026-12-25').exercises[1].sets[0].target, 9);
});
test('Review Board resets: target = 60% of max when higher', () => {
  const st = defaultState();
  const ch = applyReviewTargets(st, { pushups: 10, squats: 15, wallSit: 40, plank: 60 });
  assert.equal(slotState(st, 'push').target, 8);    // 60% of 10 = 6 < 8 → keep 8
  assert.equal(slotState(st, 'squat').target, 12);  // 9 < 12 → keep
  assert.equal(slotState(st, 'wallsit').target, 24);
  assert.equal(slotState(st, 'core').target, 36);
  assert.deepEqual(ch, { wallsit: 24, core: 36 });
  slotState(st, 'push').step = 2; slotState(st, 'push').target = 6;
  applyReviewTargets(st, { pushups: 15 });
  assert.equal(slotState(st, 'push').target, 9);
});
