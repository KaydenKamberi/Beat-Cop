import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setup, newPage, shot } from './helpers.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });

test('settings persist across reload (localStorage)', async () => {
  const page = await newPage(env, { storage: { onboarded: true }, today: '2026-12-21' });
  await page.go();
  await page.click('#tabs button[data-tab=settings]');
  await page.click('label.toggle:has(#set-pullup)');
  await page.fill('#set-academy', '2027-06-20'); await page.dispatchEvent('#set-academy', 'change');
  await page.reload();
  await page.click('#tabs button[data-tab=settings]');
  assert.equal(await page.isChecked('#set-pullup'), true);
  assert.equal(await page.inputValue('#set-academy'), '2027-06-20');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('beatcop.v1')));
  assert.deepEqual(st.pullupEvents, [{ on: true, from: '2026-12-23' }]);
  await shot(page, 1, 'settings');
  assert.deepEqual(page.errors, []);
});

test('export then import restores identical data', async () => {
  const page = await newPage(env, { storage: { onboarded: true }, today: '2026-12-21' });
  await page.go();
  await page.evaluate(() => { const c = window.__beatcop; c.state.workouts['2026-12-21'] = { type: 'A', closed: true }; c.state.profile.weightLb = 161; c.save(); });
  const before = await page.evaluate(() => localStorage.getItem('beatcop.v1'));
  await page.click('#tabs button[data-tab=settings]');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#set-export')]);
  const file = await dl.path();
  // wipe, then import
  await page.click('#set-reset'); await page.click('#reset-confirm');
  assert.notEqual(await page.evaluate(() => localStorage.getItem('beatcop.v1')), before);
  await page.setInputFiles('#set-import', file);
  await page.waitForFunction(b => localStorage.getItem('beatcop.v1') === b, before);
  assert.ok(fs.statSync(file).size > 100);
  assert.deepEqual(page.errors, []);
});
