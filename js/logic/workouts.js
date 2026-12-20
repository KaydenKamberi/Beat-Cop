// Workout engine: exercise ladders, double progression, phases, run plan (PRD 6.3, 6.11).
import { dayInfo } from './schedule.js';
import { hasPullupBlock } from './store.js';

const R = (name, unit, lo, hi, extra = {}) => ({ name, unit, range: [lo, hi], ...extra });

// Variation ladders (easiest -> hardest). PRD 6.11 table.
export const LADDERS = {
  push: [R('High incline push-up', 'reps', 8, 12), R('Low incline push-up', 'reps', 8, 12), R('Full push-up', 'reps', 6, 12),
    R('Diamond push-up', 'reps', 6, 12), R('Decline push-up (feet on couch)', 'reps', 6, 12), R('Archer push-up', 'reps', 4, 8, { perSide: true }),
    R('Assisted one-arm push-up', 'reps', 3, 6, { perSide: true })],
  pull: [R('Dead hang', 'sec', 10, 30), R('Scapular pulls', 'reps', 8, 12), R('Negative pull-up', 'reps', 3, 6),
    R('Chair-assisted pull-up', 'reps', 5, 8), R('Chin-up', 'reps', 1, 5), R('Full pull-up', 'reps', 1, 5), R('Pull-ups (more reps)', 'reps', 3, 8)],
  squat: [R('Bodyweight squat (slow)', 'reps', 12, 20), R('Pause squat (3 sec at bottom)', 'reps', 10, 15), R('Split squat', 'reps', 8, 12, { perSide: true }),
    R('Bulgarian split squat (back foot on couch)', 'reps', 8, 12, { perSide: true }), R('Jump squat', 'reps', 10, 15), R('Assisted pistol squat', 'reps', 3, 6, { perSide: true })],
  legHold: [R('Wall sit', 'sec', 15, 45)],
  core: [R('Plank', 'sec', 30, 60), R('Plank shoulder taps', 'reps', 16, 30), R('Hollow hold', 'sec', 20, 40),
    R('Hanging knee raises', 'reps', 8, 12, { bar: true }), R('Hanging leg raises', 'reps', 6, 10, { bar: true })],
  glutes: [R('Glute bridge', 'reps', 12, 20), R('Single-leg glute bridge', 'reps', 8, 12, { perSide: true })],
};

// Exercise slots. `ladder` slots climb a ladder; others grow their range when topped.
export const SLOTS = {
  push:     { ladder: 'push', start: 0, target: 8, group: 'push' },                  // incline push-ups 3x8
  squat:    { ladder: 'squat', start: 0, target: 12, group: 'squat' },               // slow squats 3x12
  wallsit:  { ladder: 'legHold', start: 0, target: 15, grow: 15 },                   // wall sit 3x15 sec
  core:     { ladder: 'core', start: 0, target: 30 },                                // plank 3x30 sec
  negpush:  { def: R('Negative push-up (slow lower)', 'reps', 3, 6), target: 3, grow: 2, group: 'push' },
  lunges:   { def: R('Lunges', 'reps', 6, 10, { perSide: true }), target: 6, grow: 2 },
  glutes:   { ladder: 'glutes', start: 0, target: 12 },
  situps:   { def: R('Sit-ups', 'reps', 15, 25), target: 15, grow: 5 },
  jacks:    { def: R('Jumping jacks', 'sec', 30, 45), target: 30, grow: 15 },
  deadhang: { def: R('Dead hang (max)', 'sec', 10, 30, { max: true }), target: 10, grow: 10, group: 'pull' },
  pull:     { ladder: 'pull', start: 2, target: 3, group: 'pull' },                  // negative pull-ups 3x3
  scap:     { def: R('Scapular pulls', 'reps', 8, 12), target: 8, grow: 2, group: 'pull' },
  dips:     { def: R('Dips between chairs', 'reps', 8, 12), target: 8, grow: 2, group: 'push' },
  hangcore: { ladder: 'core', start: 3, target: 8 },                                  // hanging core (bar)
  hollow:   { def: R('Hollow hold', 'sec', 20, 40), target: 20, grow: 10 },          // hanging core stand-in without a bar
};

export const WARMUP = 'Jumping jacks, arm circles, leg swings, high knees, squats';
export const DAY_SLOTS = { A: ['push', 'squat', 'wallsit', 'core'], B: ['negpush', 'lunges', 'glutes', 'situps', 'jacks'] };
export const PULL_BLOCK = ['deadhang', 'pull', 'scap'];

export function slotState(state, id) {
  const s = SLOTS[id];
  if (!state.progress[id]) {
    const def = stepDef(id, s.start || 0);
    state.progress[id] = { step: s.start || 0, target: s.target, range: [...def.range], topStreak: 0, missStreak: 0, newStep: false };
  }
  return state.progress[id];
}
export function stepDef(id, step) { const s = SLOTS[id]; return s.ladder ? LADDERS[s.ladder][step] : s.def; }

// Sets per exercise: 3; phase 2+ adds a 4th set on push, pull and squat movements; light week -1 (PRD 6.11).
export function setCount(slotId, info) {
  let n = 3;
  const g = SLOTS[slotId] && SLOTS[slotId].group;
  if (info.phase && info.phase.n >= 2 && ['push', 'pull', 'squat'].includes(g)) n = 4;
  if (info.lightWeek) n -= 1;
  return Math.max(1, n);
}

// Run plan (PRD 6.3 + 6.11 #5).
export function runPlan(week, lightWeek = false) {
  if (week <= 2) return { kind: 'intervals', run: 3, walk: 1, rounds: lightWeek ? 3 : 4, text: 'Run 3 min / walk 1 min' };
  if (week <= 4) return { kind: 'intervals', run: 5, walk: 1, rounds: lightWeek ? 2 : 3, text: 'Run 5 min / walk 1 min' };
  const miles = Math.min(2, 1 + 0.25 * Math.floor((week - 5) / 2));
  const plan = { kind: 'continuous', miles, text: `Run ${miles} mile${miles === 1 ? '' : 's'} without stopping` };
  if (miles >= 2 && week >= 15) plan.timedMile = true; // at 2 miles: also try to run the mile faster
  return plan;
}

function exerciseFromSlot(state, id, info) {
  const p = slotState(state, id);
  const def = stepDef(id, p.step);
  const n = setCount(id, info);
  return {
    slot: id, name: def.name, unit: def.unit, perSide: !!def.perSide, max: !!def.max, range: [...p.range],
    sets: Array.from({ length: n }, () => ({ target: p.target, actual: null, done: false })),
  };
}

// Build today's case (not yet saved). Logged workouts are stored and never rebuilt.
export function buildWorkout(state, date) {
  const info = dayInfo(date);
  const w = { date, type: info.type, week: info.week, phase: info.phase ? info.phase.n : 0, lightWeek: info.lightWeek, exercises: [], closed: false };
  if (!info.isWorkout) return w;
  w.exercises.push({ slot: 'warmup', name: '5-minute warm-up', unit: 'min', note: WARMUP, sets: [{ target: 5, actual: null, done: false }] });
  const bar = hasPullupBlock(state, date);
  if (info.isStrength) {
    const ids = [...DAY_SLOTS[info.type]];
    if (info.phase.n >= 3) ids.push(info.type === 'A' ? 'dips' : (bar ? 'hangcore' : 'hollow'));
    if (bar) ids.push(...PULL_BLOCK);
    for (const id of ids) w.exercises.push(exerciseFromSlot(state, id, info));
  } else {
    const plan = runPlan(info.week, info.lightWeek);
    if (plan.kind === 'intervals') {
      w.exercises.push({ slot: 'run', name: plan.text, unit: 'round', note: `${plan.rounds} rounds`, sets: Array.from({ length: plan.rounds }, () => ({ target: 1, actual: null, done: false })) });
    } else {
      w.exercises.push({ slot: 'run', name: plan.text, unit: 'mi', note: 'Easy pace. Walk only if you must — note it with the edit button.', sets: [{ target: plan.miles, actual: null, done: false }] });
      if (plan.timedMile) w.exercises.push({ slot: 'mile', name: 'Timed mile (try to beat your best)', unit: 'min', sets: [{ target: null, actual: null, done: false }] });
    }
    if (info.phase.n >= 4) {
      // Academy prep: higher-rep conditioning circuit on run days
      w.exercises.push({ slot: 'circuit', name: 'Conditioning circuit', unit: 'round', note: '20 jumping jacks · 10 push-ups · 20 squats · 15 sit-ups · 20 sec plank', sets: [1, 2, 3].map(() => ({ target: 1, actual: null, done: false })) });
      // ... and a weekly timed push-up and sit-up test (Saturdays)
      if (info.type === 'run' && new Date(date + 'T12:00').getDay() === 6) {
        w.exercises.push({ slot: 'test-pushups', name: 'Timed test: push-ups in 1 minute', unit: 'reps', sets: [{ target: null, actual: null, done: false }] });
        w.exercises.push({ slot: 'test-situps', name: 'Timed test: sit-ups in 1 minute', unit: 'reps', sets: [{ target: null, actual: null, done: false }] });
      }
    }
  }
  return w;
}

export function getWorkout(state, date) { return state.workouts[date] || buildWorkout(state, date); }
export function allSetsDone(w) { return w.exercises.length > 0 && w.exercises.every(e => e.sets.every(s => s.done)); }

// Double progression for one slot after a session (PRD 6.11 #1 and #2).
export function progressSlot(state, id, actuals, { hasBar = false } = {}) {
  const s = SLOTS[id], p = slotState(state, id);
  const [lo, hi] = p.range;
  const vals = actuals.filter(a => typeof a === 'number');
  if (!vals.length) return { change: 'none' };
  const allTop = vals.every(a => a >= hi);
  const reachedBottom = vals.every(a => a >= lo);
  p.topStreak = allTop ? p.topStreak + 1 : 0;
  if (p.newStep) {
    if (reachedBottom) { p.newStep = false; p.missStreak = 0; } else p.missStreak++;
    if (p.missStreak >= 2 && s.ladder && p.step > 0) {
      p.step--; const d = stepDef(id, p.step); p.range = [...d.range]; p.target = d.range[0];
      p.newStep = false; p.missStreak = 0; p.topStreak = 0;
      return { change: 'back', name: d.name };
    }
  }
  if (p.topStreak >= 2) {
    p.topStreak = 0;
    const ladder = s.ladder ? LADDERS[s.ladder] : null;
    const next = ladder && ladder[p.step + 1];
    if (next && (!next.bar || hasBar)) {
      p.step++; p.range = [...next.range]; p.target = next.range[0]; p.newStep = true; p.missStreak = 0;
      return { change: 'up', name: next.name };
    }
    const grow = s.grow || (s.ladder === 'legHold' ? 15 : (stepDef(id, p.step).unit === 'sec' ? 10 : 2));
    p.range = [lo + grow, hi + grow]; p.target = p.range[0];
    return { change: 'grow', name: stepDef(id, p.step).name };
  }
  p.target = Math.min(hi, Math.max(lo, Math.min(...vals) + 1));
  return { change: 'target', target: p.target };
}

// Close a case: mark closed and run progression on every strength slot.
export function closeWorkout(state, w, when = new Date().toISOString()) {
  w.closed = true; w.closedAt = when;
  state.workouts[w.date] = w;
  const notes = [];
  const hasBar = hasPullupBlock(state, w.date);
  for (const e of w.exercises) {
    if (!SLOTS[e.slot]) continue;
    const r = progressSlot(state, e.slot, e.sets.map(s => s.done ? (s.actual ?? s.target) : null), { hasBar });
    if (r.change === 'up') notes.push(`Promoted: ${r.name}`);
    if (r.change === 'back') notes.push(`Back one step: ${r.name}`);
    if (r.change === 'grow') notes.push(`Longer range: ${r.name}`);
  }
  return notes;
}

// Review Board reset (PRD 6.11 #4): working target = ~60% of new max when that is higher.
export const REVIEW_SLOT_MAP = { pushups: 'push', squats: 'squat', wallSit: 'wallsit', plank: 'core', situps: 'situps', deadHang: 'deadhang' };
export function applyReviewTargets(state, review) {
  const changed = {};
  for (const [field, id] of Object.entries(REVIEW_SLOT_MAP)) {
    const max = review[field];
    if (typeof max !== 'number' || max <= 0) continue;
    if (id === 'core' && slotState(state, 'core').step !== 0) continue;      // plank time only maps to the plank step
    const p = slotState(state, id);
    const t = Math.round(max * 0.6);
    if (t > p.target) { p.target = Math.min(t, p.range[1]); changed[id] = p.target; }
  }
  return changed;
}
