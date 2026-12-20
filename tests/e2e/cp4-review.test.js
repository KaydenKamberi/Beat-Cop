import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, shot } from './helpers.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });
const base = { onboarded: true, calorieTarget: 3100 };

test('Review Board is due in week 4 and shows on Today', async () => {
  let page = await newPage(env, { storage: base, today: '2027-01-10' });
  await page.go();
  assert.equal(await page.locator('#review-banner').count(), 0);
  await page.context().close();
  page = await newPage(env, { storage: base, today: '2027-01-14' });
  await page.go();
  assert.equal(await page.locator('#review-banner').count(), 1);
  await shot(page, 4, 'today-review-due');
  await page.context().close();
});

async function fillReview(page, v) {
  for (const [k, val] of Object.entries(v)) {
    if (k === 'mile') await page.selectOption('#rv-mile', val);
    else await page.fill('#rv-' + k, String(val));
  }
}

test('passing Cop requirements promotes; new targets = 60% of max when higher', async () => {
  const page = await newPage(env, { storage: base, today: '2027-01-14' });
  await page.go();
  await page.click('#review-banner');
  await page.waitForSelector('#rv-pushups');
  await fillReview(page, { pushups: 9, squats: 31, plank: 60, situps: 35, wallSit: 40, mile: 'breaks', mileTime: '11:20', runMiles: 0.75 });
  await shot(page, 4, 'review-form');
  await page.click('#submit-review');
  await page.waitForSelector('#promoted');
  assert.equal(await page.textContent('#promoted'), 'Promoted: Cop');
  await shot(page, 4, 'promotion');
  await page.click('#review-done');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('beatcop.v1')));
  assert.equal(st.rank, 1);
  assert.equal(st.progress.wallsit.target, 24);    // 60% of 40
  assert.equal(st.progress.core.target, 36);       // 60% of 60
  assert.equal(st.progress.squat.target, 19);      // 60% of 31 = 18.6 → 19
  assert.equal(st.reviews.at(-1).mileTime, 680);
  assert.equal(await page.textContent('#rank-name'), 'Cop');
  // chart per test
  await page.selectOption('#chart-pick', 'pushups');
  assert.equal(await page.locator('#chart-box polyline').count(), 1);
  assert.equal(await page.locator('#chart-box circle[r="4"]').count(), 2); // baseline + new
  await shot(page, 4, 'progress');
  for (const k of ['squats', 'plank', 'wallSit', 'mileTime']) { await page.selectOption('#chart-pick', k); assert.ok(await page.locator('#chart-box svg').count()); }
  assert.deepEqual(page.errors, []);
});

test('incline or negative reps do not count: short of full push-ups/pull-ups → no promotion', async () => {
  const page = await newPage(env, { storage: { ...base, rank: 2 }, today: '2027-04-14' });
  await page.go(); await page.click('#tabs button[data-tab=progress]'); await page.click('#start-review');
  await fillReview(page, { pushups: 20, squats: 50, wallSit: 70, negPullups: 10, pullups: 0, mile: 'nostop', runMiles: 2 });
  await page.click('#submit-review');
  await page.waitForSelector('#review-done');
  assert.equal(await page.locator('#promoted').count(), 0);
  await page.click('#review-done');
  assert.equal(await page.textContent('#rank-name'), 'Detective');
  const items = await page.locator('#next-rank-list li').allTextContents();
  assert.ok(items.some(t => t.includes('1 full pull-up')));
  assert.deepEqual(page.errors, []);
});
