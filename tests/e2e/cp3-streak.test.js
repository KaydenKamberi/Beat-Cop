import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, shot } from './helpers.js';
import { addDays } from '../../js/logic/dates.js';
import { dayInfo } from '../../js/logic/schedule.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });

// n closed workout days in a row, ending on `end` (inclusive)
function streakOf(n, end) {
  const w = {}; let d = end;
  while (n > 0) { if (dayInfo(d).isWorkout) { w[d] = { type: dayInfo(d).type, closed: true, exercises: [] }; n--; } d = addDays(d, -1); }
  return w;
}
async function room(storage, today) {
  const page = await newPage(env, { storage: { onboarded: true, calorieTarget: 3100, ...storage }, today });
  await page.go(); await page.click('#tabs button[data-tab=caseroom]');
  return page;
}

test('logged workout day +1, missed day resets to 0, rest days and food never change it', async () => {
  let page = await room({ workouts: streakOf(3, '2026-12-23') }, '2026-12-23');
  assert.equal(await page.textContent('#streak-current'), '3');
  await page.context().close();
  // Thursday is a rest day: still 3 (and food logged doesn't matter)
  page = await room({ workouts: streakOf(3, '2026-12-23'), food: { '2026-12-24': { entries: [{ name: 'x', protein: 300, cal: 9000 }] } } }, '2026-12-24');
  assert.equal(await page.textContent('#streak-current'), '3');
  await page.context().close();
  // Friday morning, not yet logged: still 3
  page = await room({ workouts: streakOf(3, '2026-12-23') }, '2026-12-25');
  assert.equal(await page.textContent('#streak-current'), '3');
  await page.context().close();
  // Saturday: Friday was missed → 0, best stays 3
  page = await room({ workouts: streakOf(3, '2026-12-23') }, '2026-12-26');
  assert.equal(await page.textContent('#streak-current'), '0');
  assert.equal(await page.textContent('#streak-best'), '3');
  assert.equal(await page.getAttribute('#caseroom-scene', 'data-tier'), '1');
  await shot(page, 3, 'caseroom-broken');
  assert.deepEqual(page.errors, []);
  await page.context().close();
});

test('closing today’s workout raises the Case Record on screen', async () => {
  const page = await newPage(env, { storage: { onboarded: true, calorieTarget: 3100, workouts: streakOf(2, '2026-12-22') }, today: '2026-12-23' });
  await page.go();
  assert.ok((await page.textContent('#home-streak')).includes('2'));
  await page.evaluate(() => { const c = window.__beatcop; const d = '2026-12-23'; c.state.workouts[d] = { type: 'B', closed: true, exercises: [] }; c.save(); c.render(); });
  assert.ok((await page.textContent('#home-streak')).includes('3'));
  await shot(page, 3, 'home-streak');
});

for (const [n, tier] of [[1, 1], [7, 2], [14, 3], [30, 4], [60, 5], [90, 6]]) {
  test(`Case Room shows tier ${tier} for a ${n}-day record`, async () => {
    const end = '2027-06-01';
    const page = await room({ workouts: streakOf(n, end), rank: Math.min(3, Math.floor(tier / 2)) }, end);
    assert.equal(await page.textContent('#streak-current'), String(n));
    assert.equal(await page.getAttribute('#caseroom-scene', 'data-tier'), String(tier));
    await shot(page, 3, `caseroom-${n}`);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  });
}
