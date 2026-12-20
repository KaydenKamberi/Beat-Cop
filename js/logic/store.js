// App state: defaults, localStorage persistence, JSON export/import (PRD 7).
import { today } from './dates.js';
import { nextStrengthDay } from './schedule.js';

export const KEY = 'beatcop.v1';
export const SCHEMA = 1;

// PRD 3: baseline diagnostic, Dec 19 2026.
export const BASELINE_REVIEW = {
  date: '2026-12-19', baseline: true,
  pushups: 3, squats: 20, plank: 35, situps: 30, wallSit: 12, deadHang: null,
  mileTime: null, mileDone: false, mileNoStop: false, runMiles: 0.5, negPullups: 0, pullups: 0,
};

export function defaultState() {
  return {
    schema: SCHEMA,
    onboarded: false,
    profile: { heightIn: 74, age: 16, weightLb: 157.6, sex: 'male' },
    settings: { academyDate: '2027-06-03', pullupBar: false, sound: true },
    pullupEvents: [],          // [{ on, from: 'YYYY-MM-DD' }] in the order they were toggled
    workouts: {},              // date -> { type, exercises:[...], closed, closedAt }
    progress: {},              // slot id -> { step, target, range, topStreak, missStreak, newStep }
    reviews: [structuredClone(BASELINE_REVIEW)],
    rank: 0,
    promotions: [],            // [{ date, rank }]
    weighIns: [],              // [{ date, weight, calories, message }]
    calorieTarget: null,       // set at onboarding (PRD 6.7)
    food: {},                  // date -> { checklist:{b,l,d,water}, entries:[...] }
    myFoods: [],
    myRecipes: [],
    frozen: null,              // editable copy of the frozen-meal list (null = defaults)
    bestStreak: 0,
  };
}

function merge(base, data) {
  const out = { ...base, ...data };
  out.profile = { ...base.profile, ...(data.profile || {}) };
  out.settings = { ...base.settings, ...(data.settings || {}) };
  return out;
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(KEY);
    if (!raw) return defaultState();
    return merge(defaultState(), JSON.parse(raw));
  } catch { return defaultState(); }
}
export function save(state, storage = globalThis.localStorage) { storage.setItem(KEY, JSON.stringify(state)); }

export function exportJSON(state) {
  return JSON.stringify({ app: 'beat-cop', exportedAt: new Date().toISOString(), data: state }, null, 2);
}
export function importJSON(text) {
  const obj = JSON.parse(text);
  const data = obj && obj.app === 'beat-cop' ? obj.data : obj;
  if (!data || typeof data !== 'object' || !('workouts' in data) || !('profile' in data)) throw new Error('Not a Beat Cop backup file');
  return merge(defaultState(), data);
}

// ---- Pull-up bar switch (PRD 6.10) ----
// On: block starts on the next strength day after `date`. Off: removed from `date` on (logged workouts keep theirs).
export function setPullupBar(state, on, date = today()) {
  state.settings.pullupBar = !!on;
  state.pullupEvents.push({ on: !!on, from: on ? nextStrengthDay(date) : date });
  return state;
}
export function hasPullupBlock(state, date) {
  let active = false;
  for (const e of state.pullupEvents) if (e.from <= date) active = e.on;
  return active;
}
