// Case Record (PRD 6.5): +1 for each logged scheduled workout day; a workout day not logged
// by midnight resets it to 0. Rest days and food never change it. Missed days are not made up.
import { START, addDays, diffDays } from './dates.js';
import { dayInfo } from './schedule.js';

export function computeStreak(workouts, todayStr) {
  let streak = 0, best = 0;
  const history = [];
  if (diffDays(START, todayStr) < 0) return { current: 0, best: 0, history };
  for (let d = START; d <= todayStr; d = addDays(d, 1)) {
    const info = dayInfo(d);
    if (!info.isWorkout) continue;
    const w = workouts[d];
    const logged = !!(w && w.closed);
    if (logged) { streak++; history.push({ date: d, status: 'done' }); }
    else if (d < todayStr) { streak = 0; history.push({ date: d, status: 'missed' }); }
    else history.push({ date: d, status: 'pending' }); // today: still time before midnight
    best = Math.max(best, streak);
  }
  return { current: streak, best, history };
}

// Case Room tiers (PRD 4.4). A broken streak (0) shows the one-small-stack room.
export const TIERS = [
  { min: 0, max: 6, tier: 1, text: 'A small stack on the desk' },
  { min: 7, max: 13, tier: 2, text: 'Tall stacks on the desk' },
  { min: 14, max: 29, tier: 3, text: 'Stacks on the floor around the desk' },
  { min: 30, max: 59, tier: 4, text: 'Boxes of files against the walls' },
  { min: 60, max: 89, tier: 5, text: 'Files nearly to the ceiling — a path to the desk' },
  { min: 90, max: Infinity, tier: 6, text: 'Room overflowing — files spilling out the door' },
];
export function roomTier(streak) { return TIERS.find(t => streak >= t.min && streak <= t.max); }
export function nextTier(streak) { return TIERS.find(t => t.min > streak) || null; }
