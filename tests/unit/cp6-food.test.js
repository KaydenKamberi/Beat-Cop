import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bmr, startCalories, proteinTarget, physicalRule, recordPhysical, physicalDue, toGrams, entryFor, totals, parseIngredient, recipeTotals, fromOFF, unitsFor, maintenance, targets } from '../../js/logic/food.js';
import { defaultState } from '../../js/logic/store.js';
import { RECIPES, FROZEN_DEFAULT } from '../../js/logic/recipes.js';

const foods = JSON.parse(fs.readFileSync('data/foods.json', 'utf8')).foods;
const P = { weightLb: 157.6, heightIn: 74, age: 16 };
const byName = n => foods.find(f => f.name === n);

test('starting targets: BMR ≈ 1,815, ~3,100 calories, ~120 g protein', () => {
  assert.ok(Math.abs(bmr(P) - 1815) < 2, String(bmr(P)));
  assert.equal(startCalories(P), 3100);
  assert.equal(proteinTarget(157.6), 120);
  assert.deepEqual(targets(defaultState()), { protein: 120, calories: 3100 });
});
test('protein = 0.75 g × body weight', () => { assert.equal(proteinTarget(170), 130); assert.equal(proteinTarget(160), 120); });
test('monthly rule thresholds', () => {
  assert.deepEqual(physicalRule(0.2), { change: 150, message: 'Eat a bit more.' });
  assert.deepEqual(physicalRule(-1), { change: 150, message: 'Eat a bit more.' });
  assert.deepEqual(physicalRule(0.5), { change: 0, message: 'On track.' });
  assert.deepEqual(physicalRule(2), { change: 0, message: 'On track.' });
  assert.deepEqual(physicalRule(2.6), { change: -150, message: 'Slow it down a little.' });
});
test('Physical adjusts calories month to month', () => {
  const st = defaultState(); st.calorieTarget = 3100;
  recordPhysical(st, '2026-12-19', 157.6);
  assert.equal(st.calorieTarget, 3100);
  let r = recordPhysical(st, '2027-01-19', 157.8);      // +0.2 → +150
  assert.equal(r.message, 'Eat a bit more.'); assert.equal(st.calorieTarget, 3250);
  r = recordPhysical(st, '2027-02-19', 159.0);          // +1.2 → same
  assert.equal(r.message, 'On track.'); assert.equal(st.calorieTarget, 3250);
  r = recordPhysical(st, '2027-03-19', 162.0);          // +3 → −150
  assert.equal(r.message, 'Slow it down a little.'); assert.equal(st.calorieTarget, 3100);
  assert.equal(st.profile.weightLb, 162); assert.equal(r.protein, 120);
});
test('a second weigh-in in the same month replaces the first (no double adjustment)', () => {
  const st = defaultState(); st.calorieTarget = 3100;
  recordPhysical(st, '2026-12-19', 157.6);
  recordPhysical(st, '2027-01-05', 157.7);
  recordPhysical(st, '2027-01-25', 157.8);
  assert.equal(st.weighIns.length, 2); assert.equal(st.calorieTarget, 3250);
  assert.equal(physicalDue(st, '2027-01-30'), false); assert.equal(physicalDue(st, '2027-02-01'), true);
});
test('never below maintenance, never a goal to lose weight', () => {
  const st = defaultState(); st.calorieTarget = 2900;
  recordPhysical(st, '2026-12-01', 150); recordPhysical(st, '2027-01-01', 160);
  assert.ok(st.calorieTarget >= Math.round(maintenance(st.profile) / 50) * 50);
});
test('built-in food list: ~150 foods with full nutrition', () => {
  assert.ok(foods.length >= 140 && foods.length <= 180, String(foods.length));
  for (const f of foods) { for (const k of ['p', 'kcal', 'c', 'f']) assert.equal(typeof f[k], 'number', f.name + k); assert.ok(f.kcal >= 0 && f.kcal <= 900); }
  for (const n of ['Chicken breast, cooked (skinless)', 'White rice, cooked', 'Egg, whole', 'Milk, 2%', 'Potato, baked (with skin)', 'White bread', 'Cheddar cheese']) assert.ok(byName(n), n);
});
test('unit conversion: g, oz, lb, cups, pieces', () => {
  const ch = byName('Chicken breast, cooked (skinless)'), egg = byName('Egg, whole'), rice = byName('White rice, cooked');
  assert.equal(toGrams(ch, 100, 'g'), 100);
  assert.ok(Math.abs(toGrams(ch, 1, 'oz') - 28.35) < 0.01);
  assert.ok(Math.abs(toGrams(ch, 1, 'lb') - 453.6) < 0.1);
  assert.equal(toGrams(rice, 1, 'cup'), 158);
  assert.equal(toGrams(egg, 2, 'piece'), 100);
  assert.equal(toGrams(byName('Olive oil'), 1, 'cup'), 216);
  assert.deepEqual(unitsFor(egg), ['g', 'oz', 'lb', 'cup', 'piece']);
  const e = entryFor(ch, 4, 'oz');
  assert.equal(e.protein, 35.2); assert.equal(e.cal, 187);
  assert.equal(entryFor(egg, 3, 'piece').amount, '3 large eggs');
  assert.deepEqual(totals([{ protein: 10, cal: 100 }, { protein: 5.5, cal: 50, carbs: 3, fat: 1 }]), { protein: 15.5, cal: 150, carbs: 3, fat: 1 });
});
test('ingredient lines parse with amounts and units', () => {
  const a = parseIngredient('1 lb chicken breast', foods);
  assert.match(a.food.name, /Chicken breast/); assert.equal(a.grams, 454);
  const b = parseIngredient('2 cups cooked rice', foods);
  assert.equal(b.food.name, 'White rice, cooked'); assert.equal(b.grams, 316);
  const c = parseIngredient('3 eggs', foods);
  assert.match(c.food.name, /^Egg/); assert.equal(c.grams, 150);
  const d = parseIngredient('1/2 cup shredded mozzarella', foods);
  assert.match(d.food.name, /Mozzarella/); assert.equal(d.grams, 56);
  const e = parseIngredient('2 tbsp peanut butter', foods);
  assert.equal(e.grams, 32);
  assert.ok(parseIngredient('1 cup unobtainium', foods).error);
});
test('custom recipe totals add up', () => {
  const r = recipeTotals(['1 lb chicken breast, cooked', '2 cups cooked white rice'], foods, 2);
  assert.ok(r.total.protein > 140 && r.total.protein < 150, String(r.total.protein));
  assert.equal(r.perServing.protein, Math.round(r.total.protein / 2 * 10) / 10);
  assert.equal(r.items.length, 2);
});
test('recipe book: 13 air-fryer recipes with 3–5 steps, no beans/tuna; 4 frozen meals ≥ 20 g', () => {
  assert.equal(RECIPES.length, 13);
  for (const r of RECIPES) {
    assert.ok(r.steps.length >= 3 && r.steps.length <= 5, r.name);
    assert.ok(r.protein > 0 && r.cal > 0 && r.time > 0);
    assert.ok(!/bean|tuna|kale|brussels/i.test(JSON.stringify(r)), r.name);
    assert.ok(/°F|microwave/i.test(r.steps.join(' ')));
  }
  assert.equal(FROZEN_DEFAULT.length, 4);
  assert.ok(FROZEN_DEFAULT.every(f => f.protein >= 20));
});
test('Open Food Facts product → per-serving item', () => {
  const p = fromOFF({ code: '123', product_name: 'Chicken Bowl', brands: 'Real Good Foods,RGF', serving_size: '1 bowl (255 g)',
    nutriments: { proteins_serving: 36, 'energy-kcal_serving': 430, carbohydrates_serving: 20, fat_serving: 18, proteins_100g: 14 } });
  assert.deepEqual(p, { name: 'Real Good Foods Chicken Bowl', serving: '1 bowl (255 g)', protein: 36, cal: 430, carbs: 20, fat: 18, barcode: '123', source: 'off' });
  const q = fromOFF({ product_name: 'Oats', nutriments: { proteins_100g: 13, energy_100g: 1590 } });
  assert.equal(q.serving, '100 g'); assert.equal(q.cal, 380);
  assert.equal(fromOFF({ product_name: 'x', nutriments: {} }), null);
});
test('food list comes from the USDA SR Legacy download (most foods carry an FDC id)', () => {
  const withId = foods.filter(f => f.fdc && f.usda);
  assert.ok(withId.length >= 140, String(withId.length));
  assert.equal(byName('Chicken breast, cooked (skinless)').fdc > 0, true);
});
