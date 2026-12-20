import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRank, reviewDue, submitReview, checklist, series } from '../../js/logic/ranks.js';
import { defaultState } from '../../js/logic/store.js';
import { slotState } from '../../js/logic/workouts.js';

const cop = { pushups: 8, squats: 30, wallSit: 30, mileDone: true };
const det = { pushups: 12, squats: 40, wallSit: 45, mileDone: true, mileNoStop: true, negPullups: 3 };
const hom = { pushups: 15, squats: 40, wallSit: 60, mileDone: true, mileNoStop: true, negPullups: 5, pullups: 1, runMiles: 1.5, runNoStop: true };

test('baseline stats stay Rookie', () => {
  assert.equal(evaluateRank({ pushups: 3, squats: 20, wallSit: 12, plank: 35 }, 0), 0);
});
test('exact requirements promote', () => {
  assert.equal(evaluateRank(cop, 0), 1);
  assert.equal(evaluateRank(det, 0), 2);
  assert.equal(evaluateRank(hom, 0), 3);
});
test('one number short does not promote', () => {
  assert.equal(evaluateRank({ ...cop, pushups: 7 }, 0), 0);
  assert.equal(evaluateRank({ ...cop, mileDone: false }, 0), 0);
  assert.equal(evaluateRank({ ...det, negPullups: 2 }, 1), 1);
  assert.equal(evaluateRank({ ...det, mileNoStop: false, runMiles: 0.75 }, 1), 1);
  assert.equal(evaluateRank({ ...hom, pullups: 0 }, 2), 2);
  assert.equal(evaluateRank({ ...hom, runMiles: 1.25 }, 2), 2);
  assert.equal(evaluateRank({ ...det, mileNoStop: false, runMiles: 1 }, 1), 2); // a 1-mile continuous run counts
});
test('only full push-ups and full pull-ups count (negatives do not stand in for pull-ups)', () => {
  assert.equal(evaluateRank({ ...hom, pullups: 0, negPullups: 20 }, 2), 2);
  assert.equal(evaluateRank({ ...cop, pushups: undefined, inclinePushups: 30 }, 0), 0);
});
test('never demotes', () => { assert.equal(evaluateRank({ pushups: 1 }, 2), 2); });
test('Review Board due in week 4 of each block, once', () => {
  const st = defaultState();
  assert.equal(reviewDue(st, '2026-12-21'), false);
  assert.equal(reviewDue(st, '2027-01-10'), false); // week 3
  assert.equal(reviewDue(st, '2027-01-11'), true);  // week 4
  assert.equal(reviewDue(st, '2027-01-17'), true);
  st.reviews.push({ date: '2027-01-12', pushups: 6 });
  assert.equal(reviewDue(st, '2027-01-13'), false);
  assert.equal(reviewDue(st, '2027-01-18'), false); // week 5
  assert.equal(reviewDue(st, '2027-02-08'), true);  // week 8
});
test('submitting a review resets targets to 60% when higher and promotes', () => {
  const st = defaultState();
  slotState(st, 'wallsit');
  const r = submitReview(st, { date: '2027-01-16', ...cop, wallSit: 40, squats: 30 });
  assert.equal(r.promoted, true); assert.equal(st.rank, 1);
  assert.equal(slotState(st, 'wallsit').target, 24);
  assert.equal(slotState(st, 'squat').target, 18);
  assert.deepEqual(st.promotions, [{ date: '2027-01-16', rank: 1 }]);
  assert.deepEqual(series(st, 'pushups').map(x => x.v), [3, 8]);
});
test('checklist shows what is met', () => {
  assert.deepEqual(checklist({ pushups: 9, squats: 10 }, 1).map(x => x.met), [true, false, false, false]);
});
