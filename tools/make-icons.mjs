// Renders the app icons (PNG) from the in-code pixel art. Run: node tools/make-icons.mjs
import fs from 'node:fs';
import { setup } from '../tests/e2e/helpers.js';
const env = await setup();
const page = await (await env.browser.newContext()).newPage();
await page.goto(env.base + 'tools/icon.html');
for (const size of [180, 192, 512]) {
  const data = await page.evaluate(s => window.renderIcon(s), size);
  const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`;
  fs.writeFileSync('icons/' + name, Buffer.from(data.split(',')[1], 'base64'));
  console.log('wrote icons/' + name);
}
await env.close();
