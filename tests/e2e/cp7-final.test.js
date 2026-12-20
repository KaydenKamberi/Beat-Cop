import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setup, newPage, shot } from './helpers.js';
import { diffDays } from '../../js/logic/dates.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });

const pngSize = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('installable: manifest, icons of the right size, iOS meta tags', () => {
  const m = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  for (const k of ['name', 'short_name', 'start_url', 'display', 'icons', 'theme_color', 'background_color']) assert.ok(m[k], k);
  for (const i of m.icons) { const [w, h] = pngSize(i.src); assert.equal(`${w}x${h}`, i.sizes); }
  assert.deepEqual(pngSize('icons/apple-touch-icon.png'), [180, 180]);
  const html = fs.readFileSync('index.html', 'utf8');
  for (const t of ['apple-mobile-web-app-capable', 'apple-mobile-web-app-title', 'viewport-fit=cover', 'apple-touch-icon']) assert.ok(html.includes(t), t);
});

test('onboarding sets targets from height, age, weight', async () => {
  const page = await newPage(env, { storage: null, today: '2026-12-20' });
  await page.go();
  await page.waitForSelector('#onboarding');
  assert.equal(await page.inputValue('#ob-ft'), '6'); assert.equal(await page.inputValue('#ob-in'), '2');
  assert.equal(await page.inputValue('#ob-age'), '16'); assert.equal(await page.inputValue('#ob-weight'), '157.6');
  assert.equal(await page.textContent('#ob-cal'), '~3,100');
  assert.equal(await page.textContent('#ob-protein'), '120 g');
  await shot(page, 7, 'onboarding');
  await page.fill('#ob-weight', '170'); await page.dispatchEvent('#ob-weight', 'input');
  assert.equal(await page.textContent('#ob-protein'), '130 g');
  await page.fill('#ob-weight', '157.6'); await page.dispatchEvent('#ob-weight', 'input');
  await page.click('#ob-start');
  assert.equal(await page.locator('#onboarding').count(), 0);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('beatcop.v1')));
  assert.equal(st.onboarded, true); assert.equal(st.calorieTarget, 3100); assert.equal(st.weighIns.length, 1);
  assert.deepEqual(page.errors, []);
});

test('countdown to June 3, 2027 by default; follows the setting', async () => {
  const page = await newPage(env, { storage: { onboarded: true, calorieTarget: 3100 }, today: '2026-12-20' });
  await page.go();
  const n = diffDays('2026-12-20', '2027-06-03');
  assert.equal(n, 165);
  assert.ok((await page.textContent('#countdown')).includes('165'));
  await page.click('#tabs button[data-tab=settings]');
  await page.fill('#set-academy', '2027-07-01'); await page.dispatchEvent('#set-academy', 'change');
  await page.click('#tabs button[data-tab=today]');
  assert.ok((await page.textContent('#countdown')).includes(String(diffDays('2026-12-20', '2027-07-01'))));
});

test('reset brings back onboarding with defaults', async () => {
  const page = await newPage(env, { storage: { onboarded: true, calorieTarget: 3100, rank: 2, workouts: { '2026-12-21': { closed: true } } }, today: '2026-12-22' });
  await page.go(); await page.click('#tabs button[data-tab=settings]');
  await page.click('#set-reset'); await shot(page, 7, 'reset-confirm'); await page.click('#reset-confirm');
  await page.waitForSelector('#onboarding');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('beatcop.v1')));
  assert.equal(st.rank, 0); assert.deepEqual(st.workouts, {});
});

test('full run-through at iPhone size with no console errors', async () => {
  const errors = [];
  const page = await newPage(env, { storage: null, today: '2026-12-21', errors });
  await page.go();
  await page.click('#ob-start');
  await shot(page, 7, '01-today');
  // work the case
  await page.click('#open-case');
  const sets = page.locator('.set[aria-pressed=false]');
  while (await sets.count()) { await sets.first().click(); const sk = page.locator('#rest-skip'); if (await sk.count()) await sk.click(); }
  await page.click('#close-case');
  await page.waitForSelector('#stamp'); await page.click('#stamp');
  await page.waitForSelector('#home-streak');
  assert.ok((await page.textContent('#home-streak')).includes('1'));
  await shot(page, 7, '02-today-closed');
  await page.click('#tabs button[data-tab=caseroom]'); await shot(page, 7, '03-caseroom');
  await page.click('#tabs button[data-tab=food]');
  await page.click('[data-quick="0"]'); await page.click('#food-checklist li[data-item=breakfast]');
  await shot(page, 7, '04-food');
  await page.click('#food-seg button[data-sub=recipes]'); await shot(page, 7, '05-recipes');
  await page.click('#recipe-seg button[data-book=frozen]'); await shot(page, 7, '06-frozen');
  await page.click('#food-seg button[data-sub=mine]'); await shot(page, 7, '07-myfoods');
  await page.click('#tabs button[data-tab=progress]'); await shot(page, 7, '08-progress');
  await page.click('#start-review'); await shot(page, 7, '09-review-board');
  await page.click('#tabs button[data-tab=settings]'); await shot(page, 7, '10-settings');
  // no horizontal overflow on any screen
  for (const t of ['today', 'caseroom', 'food', 'progress', 'settings']) {
    await page.click(`#tabs button[data-tab=${t}]`);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 390, `${t} overflows: ${w}`);
  }
  assert.deepEqual(errors, []);
});

test('home-screen pull-up bar button adds the block from the next strength day', async () => {
  const page = await newPage(env, { storage: { onboarded: true, calorieTarget: 3100 }, today: '2026-12-21' });
  await page.go();
  await page.click('#home-pullup');
  assert.equal(await page.locator('#home-pullup').count(), 0);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('beatcop.v1')));
  assert.equal(st.settings.pullupBar, true);
  assert.deepEqual(st.pullupEvents, [{ on: true, from: '2026-12-23' }]);
  assert.ok(!(await page.textContent('#today-case')).includes('Negative pull-up')); // today unchanged
});
