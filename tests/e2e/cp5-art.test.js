import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, newPage, shot } from './helpers.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });

for (const rank of [0, 1, 2, 3]) {
  test(`home scene for rank ${rank} renders and animates`, async () => {
    const page = await newPage(env, { storage: { onboarded: true, calorieTarget: 3100, rank }, today: '2027-01-05' });
    await page.go();
    await page.waitForSelector('#home-scene canvas');
    assert.equal(await page.getAttribute('#home-scene', 'data-rank'), String(rank));
    const a = await page.evaluate(() => document.querySelector('#home-scene canvas').toDataURL());
    await page.waitForTimeout(400);
    const b = await page.evaluate(() => document.querySelector('#home-scene canvas').toDataURL());
    assert.notEqual(a, b, 'scene animates');
    // only palette colors on the canvas
    const bad = await page.evaluate(() => {
      const c = document.querySelector('#home-scene canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const ok = new Set(['7,8,12', '18,20,26', '31,34,43', '201,194,180', '94,98,108', '185,120,44', '142,42,37']);
      let n = 0; for (let i = 0; i < d.length; i += 4) if (!ok.has(`${d[i]},${d[i + 1]},${d[i + 2]}`)) n++; return n;
    });
    assert.equal(bad, 0);
    await page.locator('#home-scene').screenshot({ path: `screenshots/cp-5/scene-rank-${rank}.png` });
    await shot(page, 5, `home-rank-${rank}`);
    await page.click('#tabs button[data-tab=caseroom]');
    await page.locator('#caseroom-scene').screenshot({ path: `screenshots/cp-5/caseroom-rank-${rank}.png` });
    assert.deepEqual(page.errors, []);
    await page.context().close();
  });
}

test('sprite and icon gallery', async () => {
  const page = await newPage(env, {});
  await page.goto(env.base + 'tools/gallery.html');
  await page.waitForFunction(() => window.done);
  await shot(page, 5, 'gallery');
  assert.deepEqual(page.errors, []);
});
