import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setup, newPage, shot } from './helpers.js';

let env;
before(async () => { env = await setup(); });
after(async () => { await env.close(); });

test('manifest is valid and references existing icons', () => {
  const m = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.background_color, '#07080C');
  for (const i of m.icons) assert.ok(fs.existsSync(i.src), i.src);
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /rel="manifest"/);
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /apple-mobile-web-app-capable/);
});

test('every file the service worker pre-caches exists', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  const list = JSON.parse('[' + sw.match(/const SHELL = \[([\s\S]*?)\];/)[1].replace(/'/g, '"').replace(/,\s*$/, '') + ']');
  for (const f of list) if (f !== './') assert.ok(fs.existsSync(f), 'missing ' + f);
});

test('service worker installs and the app opens offline', async () => {
  const ctx = await env.browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(env.base + 'index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the SW
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('#tabs button');
  assert.equal(await page.locator('#tabs button').count(), 5);
  await ctx.close();
});

test('palette, pixel font and five tabs switch screens', async () => {
  const page = await newPage(env, { storage: { onboarded: true } });
  await page.go();
  await page.waitForSelector('#tabs button');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.equal(bg, 'rgb(7, 8, 12)');
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.fonts.check('12px PressStart')), 'pixel font loaded');
  const ff = await page.evaluate(() => getComputedStyle(document.querySelector('#tabs button')).fontFamily);
  assert.match(ff, /PressStart/);
  const labels = await page.locator('#tabs button').allInnerTexts();
  assert.deepEqual(labels.map(s => s.trim().toUpperCase()), ['TODAY', 'CASE ROOM', 'FOOD', 'PROGRESS', 'SETTINGS']);
  for (const id of ['today', 'caseroom', 'food', 'progress', 'settings']) {
    await page.click(`#tabs button[data-tab=${id}]`);
    assert.equal(await page.getAttribute('#screen', 'data-screen'), id);
    assert.equal(await page.getAttribute(`#tabs button[data-tab=${id}]`, 'class'), 'active');
  }
  await shot(page, 0, 'shell');
  assert.deepEqual(page.errors, []);
});

test('service worker pre-caches every app script', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  for (const f of walk('js')) assert.ok(sw.includes(`'${f}'`), f + ' not cached — run node tools/update-sw.mjs');
});
