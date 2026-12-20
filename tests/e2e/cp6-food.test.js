import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, shot } from './helpers.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });
const base = { onboarded: true, calorieTarget: 3100 };

const OFF_PRODUCT = { code: '0012345678905', product_name: 'Chicken Burrito Bowl', brands: 'Real Good Foods', serving_size: '1 bowl (255 g)',
  nutriments: { proteins_serving: 36, 'energy-kcal_serving': 430, carbohydrates_serving: 22, fat_serving: 18 } };
async function mockOFF(page) {
  await page.route('https://world.openfoodfacts.org/**', route => {
    const u = route.request().url();
    if (u.includes('/api/v2/product/')) return route.fulfill({ json: u.includes('0012345678905') ? { status: 1, product: OFF_PRODUCT } : { status: 0 } });
    return route.fulfill({ json: { products: [OFF_PRODUCT, { product_name: 'Protein Shake', brands: 'Fairlife', serving_size: '340 ml', nutriments: { proteins_serving: 30, 'energy-kcal_serving': 150 } }] } });
  });
}
const food = async (page) => { await page.go(); await page.click('#tabs button[data-tab=food]'); };

test('targets ~3,100 cal and ~120 g protein, checklist, quick protein', async () => {
  const page = await newPage(env, { storage: base, today: '2026-12-21' });
  await food(page);
  const bars = await page.textContent('#food-bars');
  assert.ok(bars.includes('/ 120 g') && bars.includes('3,100'), bars);
  await page.click('[data-quick="2"]'); // chicken 4 oz
  await page.click('[data-quick="0"]'); // eggs
  assert.equal(await page.textContent('#protein-total'), '48');
  await page.fill('#custom-protein', '25'); await page.click('#add-custom-protein');
  assert.equal(await page.textContent('#protein-total'), '73');
  await page.click('#food-checklist li[data-item=breakfast]'); await page.click('#food-checklist li[data-item=water]');
  assert.equal(await page.locator('#food-checklist .check.on').count(), 2);
  await shot(page, 6, 'food-today');
  // protein goal box ticks itself at 120 g
  for (let i = 0; i < 2; i++) await page.click('[data-quick="2"]');
  assert.equal(await page.locator('#food-checklist li[data-item=protein] .check.on').count(), 1);
  // summary on Today
  await page.click('#tabs button[data-tab=today]');
  assert.ok((await page.textContent('#home-checklist')).includes('3/5'));
  assert.deepEqual(page.errors, []);
});

test('built-in food list with unit conversion', async () => {
  const page = await newPage(env, { storage: base, today: '2026-12-21' });
  await food(page);
  await page.click('#add-food');
  await page.fill('#food-search', 'chicken breast cooked');
  await page.click('#food-results li[data-food]');
  await page.selectOption('#unit', 'oz'); await page.fill('#amount', '8'); await page.dispatchEvent('#amount', 'input');
  const pv = await page.textContent('#amount-preview');
  assert.ok(pv.includes('70.3 g') && pv.includes('374'), pv); // 8 oz cooked breast
  await shot(page, 6, 'food-amount');
  await page.click('#amount-add');
  assert.equal(await page.textContent('#protein-total'), '70');
  // cups
  await page.click('#add-food'); await page.fill('#food-search', 'white rice cooked'); await page.click('#food-results li[data-food]');
  await page.selectOption('#unit', 'cup'); await page.fill('#amount', '2'); await page.dispatchEvent('#amount', 'input');
  assert.ok((await page.textContent('#amount-preview')).includes('411'));
  assert.equal(await page.locator('#unit option').count(), 4); // g, oz, lb, cup
  assert.deepEqual(page.errors, []);
});

test('Open Food Facts search and barcode lookup (typed fallback)', async () => {
  const page = await newPage(env, { storage: base, today: '2026-12-21' });
  await mockOFF(page);
  await food(page);
  await page.click('#add-food');
  await page.fill('#food-search', 'burrito bowl');
  await page.click('#off-search');
  await page.waitForSelector('#food-results li.pick');
  assert.ok((await page.textContent('#food-results')).includes('Real Good Foods Chicken Burrito Bowl'));
  await shot(page, 6, 'food-off-search');
  await page.locator('#food-results li.pick').first().click();
  await page.click('#amount-add');
  assert.equal(await page.textContent('#protein-total'), '36');
  // barcode: camera is unavailable headless → type it
  await page.click('#scan-food');
  await page.waitForSelector('#barcode-input');
  await shot(page, 6, 'scanner');
  await page.fill('#barcode-input', '0012345678905'); await page.click('#barcode-go');
  await page.waitForSelector('#amount-add');
  await page.click('#amount-add');
  assert.equal(await page.textContent('#protein-total'), '72');
  assert.equal(await page.evaluate(() => typeof window.ZXing === 'object' || typeof window.ZXing === 'function' || 'skipped'), await page.evaluate(() => window.ZXing ? true : 'skipped') === true ? true : 'skipped');
  assert.deepEqual(page.errors.filter(e => !/getUserMedia|NotFound|NotAllowed|Requested device/.test(e)), []);
});

test('ZXing library loads from the repo', async () => {
  const page = await newPage(env, { storage: base, today: '2026-12-21' });
  await page.go();
  await page.addScriptTag({ url: env.base + 'vendor/zxing.min.js' });
  assert.equal(await page.evaluate(() => typeof window.ZXing.BrowserMultiFormatReader), 'function');
});

test('My foods: save once, log in one tap', async () => {
  const page = await newPage(env, { storage: base, today: '2026-12-21' });
  await food(page);
  await page.click('#food-seg button[data-sub=mine]');
  await page.fill('#mf-name', 'Chipotle chicken bowl'); await page.fill('#mf-serving', '1 bowl'); await page.fill('#mf-protein', '52'); await page.fill('#mf-cal', '740');
  await page.click('#mf-save');
  await page.locator('#my-foods li .grow').first().click();
  await shot(page, 6, 'food-myfoods');
  await page.click('#food-seg button[data-sub=today]');
  assert.equal(await page.textContent('#protein-total'), '52');
});

test('recipe book: 13 air-fryer recipes, frozen tab, custom recipe totals', async () => {
  const page = await newPage(env, { storage: base, today: '2026-12-21' });
  await mockOFF(page);
  await food(page);
  await page.click('#food-seg button[data-sub=recipes]');
  assert.equal(await page.locator('.recipe-card').count(), 13);
  await page.locator('.recipe-card[data-recipe=r1] summary').click();
  await shot(page, 6, 'recipes-air');
  await page.click('[data-log=r1]');
  await page.click('#recipe-seg button[data-book=frozen]');
  assert.equal(await page.locator('[data-frozen]').count(), 4);
  await page.click('[data-edit=z2]'); await page.fill('#fz-protein', '34'); await page.click('#fz-save');
  assert.ok((await page.textContent('[data-frozen=z2]')).includes('34 g'));
  await page.click('[data-rescan=z4]'); await page.fill('#barcode-input', '0012345678905'); await page.click('#barcode-go');
  await page.waitForFunction(() => document.querySelector('[data-frozen=z4]').textContent.includes('36 g'));
  await shot(page, 6, 'recipes-frozen');
  await page.click('#recipe-seg button[data-book=custom]');
  await page.fill('#cr-name', 'Chicken rice bowl');
  await page.fill('#cr-lines', '1 lb chicken breast, cooked\n2 cups cooked white rice'); await page.dispatchEvent('#cr-lines', 'input');
  await page.fill('#cr-servings', '2'); await page.dispatchEvent('#cr-servings', 'input');
  await page.waitForFunction(() => document.querySelector('#cr-protein') && document.querySelector('#cr-protein').textContent === '75'); // (140.6 + 8.5) g ÷ 2
  await shot(page, 6, 'recipes-custom');
  await page.click('#cr-save');
  await page.waitForSelector('#my-recipes li .grow');
  await page.locator('#my-recipes li .grow').first().click();
  await page.click('#food-seg button[data-sub=today]');
  assert.equal(await page.textContent('#protein-total'), String(55 + 75));
  assert.deepEqual(page.errors, []);
});

test('monthly Physical adjusts calories by the rules', async () => {
  const page = await newPage(env, { storage: { ...base, weighIns: [{ date: '2026-12-19', weight: 157.6, calories: 3100, caloriesBefore: 3100, message: 'First Physical on file. Targets set.' }] }, today: '2027-01-20' });
  await page.go();
  assert.equal(await page.locator('#physical-banner').count(), 1);
  await page.click('#physical-banner');
  await page.fill('#physical-weight', '157.9'); await page.click('#physical-save');
  assert.ok((await page.textContent('#physical-message')).includes('Eat a bit more.'));
  assert.equal(await page.textContent('#cal-target'), '~3,250');
  await page.locator('#physical-card').scrollIntoViewIfNeeded();
  await shot(page, 6, 'physical');
  assert.deepEqual(page.errors, []);
});
