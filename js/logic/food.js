// Food targets, the monthly Physical (weigh-in) algorithm, unit conversion and recipe math (PRD 6.6, 6.7, 6.8, 6.12).
import { monthKey } from './dates.js';

const LB = 0.45359237, IN = 2.54;
export const ACTIVITY = 1.55, SURPLUS = 300, STEP = 150;
const round = (n, to) => Math.round(n / to) * to;

// Mifflin-St Jeor (male): 10·kg + 6.25·cm − 5·age + 5.
export function bmr({ weightLb, heightIn, age, sex = 'male' }) {
  return 10 * weightLb * LB + 6.25 * heightIn * IN - 5 * age + (sex === 'female' ? -161 : 5);
}
export function maintenance(profile) { return bmr(profile) * ACTIVITY; }
export function startCalories(profile) { return round(maintenance(profile) + SURPLUS, 50); }
export function proteinTarget(weightLb) { return round(0.75 * weightLb, 5); }
export function calorieTarget(state) { return state.calorieTarget ?? startCalories(state.profile); }
export function targets(state) { return { protein: proteinTarget(state.profile.weightLb), calories: calorieTarget(state) }; }

// Monthly rule: compare to last month's weight.
export function physicalRule(gain) {
  if (gain < 0.5) return { change: +STEP, message: 'Eat a bit more.' };
  if (gain > 2.5) return { change: -STEP, message: 'Slow it down a little.' };
  return { change: 0, message: 'On track.' };   // 0.5–2.5 lb (the PRD's 2–2.5 gap counts as on track)
}
export function physicalDue(state, date) { return !state.weighIns.some(w => monthKey(w.date) === monthKey(date)); }

// Record a Physical. One weigh-in per calendar month (a second one in the same month replaces it).
export function recordPhysical(state, date, weight) {
  const mk = monthKey(date);
  const existing = state.weighIns.find(w => monthKey(w.date) === mk);
  const prior = state.weighIns.filter(w => monthKey(w.date) < mk).sort((a, b) => a.date.localeCompare(b.date)).pop();
  // If replacing this month's entry, start from the calories before that entry was applied.
  let base = existing ? existing.caloriesBefore : calorieTarget(state);
  let result = { change: 0, message: 'First Physical on file. Targets set.', gain: null };
  if (prior) { const gain = Math.round((weight - prior.weight) * 10) / 10; result = { ...physicalRule(gain), gain }; }
  state.profile.weightLb = weight;
  const floor = round(maintenance(state.profile), 50);   // never below maintenance
  let calories = Math.max(floor, base + result.change);
  if (calories !== base + result.change) result.message += ' (kept at maintenance — never less)';
  state.calorieTarget = calories;
  const entry = { date, weight, caloriesBefore: base, calories, message: result.message, gain: result.gain };
  if (existing) Object.assign(existing, entry); else state.weighIns.push(entry);
  state.weighIns.sort((a, b) => a.date.localeCompare(b.date));
  return { ...entry, protein: proteinTarget(weight) };
}

// ---- Units ----
export const UNITS = { g: 1, oz: 28.349523125, lb: 453.59237 };
export function unitsFor(food) { return ['g', 'oz', 'lb', ...(food.cup ? ['cup'] : []), ...(food.piece ? ['piece'] : [])]; }
export function toGrams(food, amount, unit) {
  if (UNITS[unit]) return amount * UNITS[unit];
  if (unit === 'cup') return food.cup ? amount * food.cup : null;
  if (unit === 'piece') return food.piece ? amount * food.piece : null;
  return null;
}
const r1 = n => Math.round(n * 10) / 10;
export function nutrition(food, grams) {
  const k = grams / 100;
  return { protein: r1(food.p * k), cal: Math.round(food.kcal * k), carbs: r1(food.c * k), fat: r1(food.f * k) };
}
export function entryFor(food, amount, unit) {
  const g = toGrams(food, amount, unit);
  if (g == null) return null;
  const label = unit === 'piece' ? `${amount} ${food.pieceName || 'piece'}${amount === 1 ? '' : 's'}` : `${amount} ${unit}`;
  return { name: food.name, amount: label, ...nutrition(food, g) };
}
export function totals(entries = []) {
  const t = entries.reduce((a, e) => ({ protein: a.protein + (e.protein || 0), cal: a.cal + (e.cal || 0), carbs: a.carbs + (e.carbs || 0), fat: a.fat + (e.fat || 0) }), { protein: 0, cal: 0, carbs: 0, fat: 0 });
  return { protein: r1(t.protein), cal: Math.round(t.cal), carbs: r1(t.carbs), fat: r1(t.fat) };
}

// ---- Ingredient lines: "1 lb chicken breast", "2 cups cooked rice", "1 1/2 cup cheese", "3 eggs" ----
const UNIT_ALIASES = {
  g: 'g', gram: 'g', grams: 'g', oz: 'oz', ounce: 'oz', ounces: 'oz', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  cup: 'cup', cups: 'cup', c: 'cup', tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  piece: 'piece', pieces: 'piece', slice: 'piece', slices: 'piece', each: 'piece', whole: 'piece', large: 'piece', medium: 'piece', small: 'piece',
  pouch: 'piece', pouches: 'piece', can: 'piece', patty: 'piece', patties: 'piece', breast: 'piece', breasts: 'piece', scoop: 'piece', scoops: 'piece',
};
function parseQty(s) {
  s = s.trim();
  let m = s.match(/^(\d+)\s+(\d+)\/(\d+)/); if (m) return [+m[1] + m[2] / m[3], m[0].length];
  m = s.match(/^(\d+)\/(\d+)/); if (m) return [m[1] / m[2], m[0].length];
  m = s.match(/^(\d*\.?\d+)/); if (m) return [parseFloat(m[1]), m[0].length];
  m = s.match(/^(a|an|one)\b/i); if (m) return [1, m[0].length];
  return [1, 0];
}
const STOP = new Set(['of', 'and', 'the', 'a', 'an', 'raw', 'chopped', 'diced', 'sliced', 'fresh', 'plain', 'cubed', 'cut', 'in', 'strips', 'boneless', 'skinless']);
const words = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).map(w => w.replace(/(es|s)$/, ''));
export function matchFood(name, foods) {
  const q = words(name);
  if (!q.length) return null;
  let best = null, bestScore = 0;
  for (const f of foods) {
    const fw = words(f.name);
    let hit = 0; for (const w of q) if (fw.includes(w)) hit++;
    if (!hit) continue;
    let score = hit / q.length + hit / fw.length * 0.5;
    if (/cooked/.test(name) === /cooked/.test(f.name.toLowerCase())) score += 0.05;
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return bestScore >= 0.5 ? best : null;
}
export function parseIngredient(line, foods) {
  const raw = line.trim(); if (!raw) return null;
  const [qty, used] = parseQty(raw);
  let rest = raw.slice(used).trim();
  const first = rest.split(/\s+/)[0] ? rest.split(/\s+/)[0].toLowerCase().replace(/\.$/, '') : '';
  let unit = UNIT_ALIASES[first] || null;
  if (unit) rest = rest.slice(first.length).trim();
  const food = matchFood(rest || raw, foods);
  if (!food) return { line: raw, qty, unit, food: null, error: 'No match in the food list' };
  let grams;
  if (unit === 'tbsp') grams = food.pieceName === 'tbsp' ? qty * food.piece : food.cup ? qty * food.cup / 16 : qty * 15;
  else if (unit === 'tsp') grams = food.cup ? qty * food.cup / 48 : qty * 5;
  else if (unit === 'piece' || !unit) grams = food.piece ? qty * food.piece : unit ? null : (food.cup ? qty * food.cup : qty * 100);
  else grams = toGrams(food, qty, unit);
  if (grams == null) return { line: raw, qty, unit, food, error: `Can't measure ${food.name} by ${unit}` };
  return { line: raw, qty, unit: unit || (food.piece ? 'piece' : 'cup'), food: { id: food.id, name: food.name }, grams: Math.round(grams), ...nutrition(food, grams) };
}
export function recipeTotals(lines, foods, servings = 1) {
  const items = lines.map(l => typeof l === 'string' ? parseIngredient(l, foods) : l).filter(Boolean);
  const t = totals(items.filter(i => !i.error));
  const per = { protein: r1(t.protein / servings), cal: Math.round(t.cal / servings), carbs: r1(t.carbs / servings), fat: r1(t.fat / servings) };
  return { items, total: t, perServing: per };
}

// ---- Open Food Facts product → loggable item (per serving when the label has one, else per 100 g) ----
export function fromOFF(prod) {
  if (!prod) return null;
  const n = prod.nutriments || {};
  const kcal = k => n[`energy-kcal_${k}`] ?? (n[`energy_${k}`] != null ? n[`energy_${k}`] / 4.184 : null);
  const hasServing = n.proteins_serving != null || kcal('serving') != null;
  const k = hasServing ? 'serving' : '100g';
  const protein = n[`proteins_${k}`], cal = kcal(k);
  if (protein == null && cal == null) return null;
  return {
    name: [prod.brands && prod.brands.split(',')[0], prod.product_name].filter(Boolean).join(' ') || 'Unnamed product',
    serving: hasServing ? (prod.serving_size || '1 serving') : '100 g',
    protein: r1(protein || 0), cal: Math.round(cal || 0), carbs: r1(n[`carbohydrates_${k}`] || 0), fat: r1(n[`fat_${k}`] || 0),
    barcode: prod.code || null, source: 'off',
  };
}
export const OFF_FIELDS = 'code,product_name,brands,serving_size,nutriments';
export function offProductUrl(code) { return `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`; }
export function offSearchUrl(q) { return `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=${OFF_FIELDS}`; }
