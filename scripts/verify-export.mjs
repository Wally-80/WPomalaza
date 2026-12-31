import { access, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

for (const path of [
  'index.html', 'admin/login/index.html', 'admin/dashboard/index.html',
  'proposal/index.html', 'robots.txt', 'sitemap.xml', 'manifest.json',
  'sw.js', 'offline.html', '_headers'
]) await access(new URL('../out/' + path, import.meta.url));
const manifest = JSON.parse(await readFile(new URL('../out/manifest.json', import.meta.url), 'utf8'));
for (const icon of manifest.icons) {
  const data = await readFile(new URL('../out' + icon.src, import.meta.url));
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(data.readUInt32BE(16) + 'x' + data.readUInt32BE(20), icon.sizes);
}
console.log('Static routes, Cloudflare headers, service worker and PWA icons verified.');
