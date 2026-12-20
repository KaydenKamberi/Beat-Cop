import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../serve.js';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.execPath, '../../lib/node_modules/playwright')); }
export const { chromium } = pw;

export async function setup() {
  const server = await startServer(0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  return { server, base, browser, async close() { await browser.close(); server.close(); } };
}
export async function newPage(env, { storage, today, errors } = {}) {
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errs = errors || [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  if (storage !== undefined) await page.addInitScript(s => { if (!sessionStorage.getItem('__seeded')) { localStorage.clear(); if (s) localStorage.setItem('beatcop.v1', s); sessionStorage.setItem('__seeded', '1'); } }, storage ? JSON.stringify(storage) : '');
  page.errors = errs;
  page.go = (q = '') => page.goto(env.base + 'index.html' + (today ? `?today=${today}` : '') + q);
  return page;
}
export function shot(page, cp, name) {
  const dir = path.resolve('screenshots', 'cp-' + cp); fs.mkdirSync(dir, { recursive: true });
  return page.screenshot({ path: path.join(dir, name + '.png'), fullPage: true });
}
