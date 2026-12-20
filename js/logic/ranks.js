// Ranks and the Review Board (PRD 5, 6.4). Rank tests count only full push-ups and full pull-ups.
import { dayInfo, blockRange } from './schedule.js';
import { applyReviewTargets } from './workouts.js';

export const RANK_NAMES = ['Rookie', 'Cop', 'Detective', 'Homicide Detective'];
const ge = (f, n, label) => ({ label, test: r => typeof r[f] === 'number' && r[f] >= n, field: f, need: n });
export const REQUIREMENTS = [
  [],
  [ge('pushups', 8, '8 push-ups'), ge('squats', 30, '30 squats'), ge('wallSit', 30, '30-sec wall sit'),
    { label: '1 mile (walk breaks OK)', test: r => !!(r.mileDone || r.mileNoStop) || (typeof r.runMiles === 'number' && r.runMiles >= 1) }],
  [ge('pushups', 12, '12 push-ups'), ge('squats', 40, '40 squats'), ge('wallSit', 45, '45-sec wall sit'),
    { label: '1 mile without stopping', test: r => !!r.mileNoStop || (typeof r.runMiles === 'number' && r.runMiles >= 1) }, ge('negPullups', 3, '3 negative pull-ups')],
  [ge('pushups', 15, '15+ push-ups'), ge('squats', 40, '40+ squats'), ge('wallSit', 60, '60-sec wall sit'),
    ge('pullups', 1, '1 full pull-up'), { label: '1.5 miles without stopping', test: r => typeof r.runMiles === 'number' && r.runMiles >= 1.5 }],
];
export function meets(review, rank) { return REQUIREMENTS[rank].every(q => q.test(review)); }
export function checklist(review, rank) { return REQUIREMENTS[rank].map(q => ({ label: q.label, met: !!review && q.test(review) })); }

// Promote through every rank whose requirements are met, in order. Never demotes.
export function evaluateRank(review, current) {
  let r = current;
  while (r < 3 && meets(review, r + 1)) r++;
  return r;
}

// Review Board is due in week 4 of each 4-week block, once per block.
export function reviewDue(state, date) {
  const info = dayInfo(date);
  if (!info.week || info.weekInBlock !== 4) return false;
  const { start } = blockRange(info.block);
  return !state.reviews.some(r => !r.baseline && r.date >= start && r.date <= date);
}

export const TESTS = [
  { key: 'pushups', label: 'Push-ups (full)', unit: 'reps' },
  { key: 'squats', label: 'Squats', unit: 'reps' },
  { key: 'plank', label: 'Plank', unit: 'sec' },
  { key: 'situps', label: 'Sit-ups (1 min)', unit: 'reps' },
  { key: 'wallSit', label: 'Wall sit', unit: 'sec' },
  { key: 'deadHang', label: 'Dead hang', unit: 'sec' },
  { key: 'mileTime', label: 'Timed mile', unit: 'time', lowerBetter: true },
  { key: 'negPullups', label: 'Negative pull-ups', unit: 'reps' },
  { key: 'pullups', label: 'Full pull-ups', unit: 'reps' },
  { key: 'runMiles', label: 'Longest run without stopping', unit: 'mi' },
];

// Save a Review Board: store it, reset working targets (60% rule), check promotion.
export function submitReview(state, review) {
  const r = { ...review };
  state.reviews.push(r);
  state.reviews.sort((a, b) => a.date.localeCompare(b.date));
  const targets = applyReviewTargets(state, r);
  const before = state.rank;
  state.rank = evaluateRank(r, state.rank);
  if (state.rank > before) state.promotions.push({ date: r.date, rank: state.rank });
  return { promoted: state.rank > before, rank: state.rank, targets };
}
export function series(state, key) { return state.reviews.filter(r => typeof r[key] === 'number').map(r => ({ date: r.date, v: r[key] })); }
