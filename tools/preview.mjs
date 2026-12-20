// node tools/preview.mjs "<query>" out.png  — renders tools/preview.html for eyeballing art
import { setup } from '../tests/e2e/helpers.js';
const env = await setup();
const page = await (await env.browser.newContext({ viewport: { width: +(process.argv[4] || 1400), height: 400 } })).newPage();
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto(env.base + (process.argv[5] || 'tools/preview.html') + '?' + (process.argv[2] || ''));
await page.waitForFunction(() => window.done);
await page.screenshot({ path: process.argv[3] || '/tmp/preview.png', fullPage: true });
await env.close();
