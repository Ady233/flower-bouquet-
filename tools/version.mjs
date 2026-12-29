// Writes version.json, so phones know when there's something new. Run `npm run version` before every release.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
export const FILES = ['index.html', 'style.css', 'vendor/three.js', ...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f)];
export const version = () => { const h = createHash('sha256'); for (const f of FILES) h.update(f).update(readFileSync(new URL(f, root))); return h.digest('hex').slice(0, 8); };
if (process.argv[1]?.endsWith('version.mjs')) { writeFileSync(new URL('version.json', root), JSON.stringify({ v: version(), files: FILES }) + '\n'); console.log(version()); }
