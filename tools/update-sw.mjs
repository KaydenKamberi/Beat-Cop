// Rewrites the SHELL list in sw.js with every app file, and bumps the cache version.
// Run after adding files: node tools/update-sw.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const dirs = ['css', 'fonts', 'icons', 'js', 'data', 'vendor'];
const files = ['./', 'index.html', 'manifest.webmanifest'];
const walk = d => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d).sort()) { const p = path.posix.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|css|woff2|png|json)$/.test(f)) files.push(p); } };
dirs.forEach(walk);
const hash = crypto.createHash('sha1');
for (const f of files) if (f !== './') hash.update(fs.readFileSync(f));
let sw = fs.readFileSync('sw.js', 'utf8');
sw = sw.replace(/const VERSION = '[^']*';/, `const VERSION = 'beatcop-${hash.digest('hex').slice(0, 10)}';`);
sw = sw.replace(/const SHELL = \[[\s\S]*?\];/, 'const SHELL = [\n' + files.map(f => `  '${f}',`).join('\n') + '\n];');
fs.writeFileSync('sw.js', sw);
console.log(`sw.js: ${files.length} files`);
