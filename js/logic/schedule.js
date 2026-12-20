// Calendar engine: any date -> week, block, phase and day type (PRD 6.2, 6.10, 6.11).
import { START, diffDays, weekday, addDays } from './dates.js';

// Monday-first weekly plan. JS getDay(): 0=Sun.
export const WEEK_PLAN = { 1: 'A', 2: 'run', 3: 'B', 4: 'rest', 5: 'A', 6: 'run', 0: 'rest' };
export const DAY_LABEL = { A: 'Strength A', B: 'Strength B', run: 'Run', rest: 'Rest', pre: 'Before Day 1' };
export const PHASES = [
  { n: 1, name: 'Foundation', from: 1, to: 4 },
  { n: 2, name: 'Build', from: 5, to: 8 },
  { n: 3, name: 'Strength', from: 9, to: 16 },
  { n: 4, name: 'Academy prep', from: 17, to: Infinity },
];

export function weekNumber(date) {
  const d = diffDays(START, date);
  return d < 0 ? 0 : Math.floor(d / 7) + 1;
}
export function phaseOf(week) { return week < 1 ? null : PHASES.find(p => week >= p.from && week <= p.to); }

export function dayInfo(date) {
  const week = weekNumber(date);
  if (week === 0) return { date, week: 0, block: 0, weekInBlock: 0, phase: null, type: 'pre', label: DAY_LABEL.pre, isWorkout: false, lightWeek: false };
  const type = WEEK_PLAN[weekday(date)];
  const weekInBlock = ((week - 1) % 4) + 1;
  return {
    date, week, block: Math.ceil(week / 4), weekInBlock,
    phase: phaseOf(week), type, label: DAY_LABEL[type],
    isWorkout: type !== 'rest', isStrength: type === 'A' || type === 'B',
    lightWeek: weekInBlock === 4, // PRD 6.11: week 4 of every block is lighter and ends with the Review Board
  };
}
export function isWorkoutDay(date) { return dayInfo(date).isWorkout; }
export function isStrengthDay(date) { const t = dayInfo(date).type; return t === 'A' || t === 'B'; }

// First strength day strictly after `date` (used by the pull-up bar switch: "from the next strength day on").
export function nextStrengthDay(date) {
  let d = addDays(date, 1);
  if (diffDays(d, START) > 0) d = START;
  for (let i = 0; i < 14; i++, d = addDays(d, 1)) if (isStrengthDay(d)) return d;
  return d;
}
// Block boundaries — Review Board belongs to week 4 of each block.
export function blockRange(block) {
  const start = addDays(START, (block - 1) * 28);
  return { start, end: addDays(start, 27), reviewWeekStart: addDays(start, 21) };
}
