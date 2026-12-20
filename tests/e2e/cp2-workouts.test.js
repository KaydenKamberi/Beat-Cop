import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, shot } from './helpers.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });

const onboarded = { onboarded: true, calorieTarget: 3100 };

test('Today shows the right workout for the date', async () => {
  for (const [date, label] of [['2026-12-21', 'Strength A'], ['2026-12-22', 'Run'], ['2026-12-23', 'Strength B'], ['2026-12-24', 'Rest day'], ['2026-12-20', 'Day 1 is Monday']]) {
    const page = await newPage(env, { storage: onboarded, today: date });
    await page.go();
    const txt = await page.textContent('#today-case');
    assert.ok(txt.includes(label), `${date}: ${txt}`);
    if (date === '2026-12-21') { assert.ok(txt.includes('High incline push-up')); await shot(page, 2, 'today-strength-a'); }
    if (date === '2026-12-24') await shot(page, 2, 'today-rest');
    assert.deepEqual(page.errors, []);
    await page.context().close();
  }
});

test('tap marks a set done, hold edits it, rest timer runs, stamp + sound on close', async () => {
  const page = await newPage(env, { storage: onboarded, today: '2026-12-21' });
  await page.go();
  await page.click('#open-case');
  await page.waitForSelector('#exercises .set');
  await shot(page, 2, 'case-open');
  // tap first push-up set
  const set = page.locator('.ex[data-slot=push] .set').first();
  await set.click();
  assert.equal(await set.getAttribute('aria-pressed'), 'true');
  // rest timer started at 1:30
  await page.waitForSelector('#rest-timer');
  const t = await page.textContent('#rest-left');
  assert.ok(['1:30', '1:29'].includes(t), t);
  await shot(page, 2, 'rest-timer');
  await page.click('#rest-skip');
  assert.equal(await page.locator('#rest-timer').count(), 0);
  // hold the second set to edit it
  const s2 = page.locator('.ex[data-slot=push] .set').nth(1);
  const box = await s2.boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  await page.waitForSelector('#edit-input');
  await page.click('#edit-plus'); await page.click('#edit-plus');
  await shot(page, 2, 'edit-set');
  await page.click('#edit-save');
  assert.equal((await s2.textContent()).startsWith('10'), true);
  // edit button mode
  await page.click('#edit-mode');
  await page.locator('.ex[data-slot=push] .set').nth(2).click();
  await page.fill('#edit-input', '6'); await page.dispatchEvent('#edit-input', 'input');
  await page.click('#edit-save');
  assert.ok((await page.locator('.ex[data-slot=push] .set').nth(2).getAttribute('class')).includes('under'));
  await page.click('#edit-mode');
  // close button disabled until everything is done
  assert.equal(await page.isDisabled('#close-case'), true);
  const sets = page.locator('.set[aria-pressed=false]');
  while (await sets.count()) { await sets.first().click(); const sk = page.locator('#rest-skip'); if (await sk.count()) await sk.click(); }
  assert.equal(await page.isDisabled('#close-case'), false);
  await page.click('#close-case');
  await page.waitForSelector('#stamp .stamp');
  await page.waitForTimeout(500);
  await shot(page, 2, 'case-closed-stamp');
  assert.equal(await page.evaluate(() => window.__lastSound), 'thud');
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('beatcop.v1')));
  assert.equal(st.workouts['2026-12-21'].closed, true);
  assert.deepEqual(st.workouts['2026-12-21'].exercises[1].sets.map(s => s.actual), [8, 10, 6]);
  assert.equal(st.progress.push.target, 8); // lowest set 6 + 1 = 7, clamped to the bottom of the 8–12 range
  assert.deepEqual(page.errors, []);
});

test('run day logs intervals', async () => {
  const page = await newPage(env, { storage: onboarded, today: '2026-12-22' });
  await page.go(); await page.click('#open-case');
  assert.equal(await page.locator('.ex[data-slot=run] .set').count(), 4);
  assert.ok((await page.textContent('.ex[data-slot=run]')).includes('Run 3 min / walk 1 min'));
  await shot(page, 2, 'case-run');
  assert.deepEqual(page.errors, []);
});
