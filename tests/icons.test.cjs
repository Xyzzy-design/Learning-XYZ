'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('Pages icons resolve under the project path, match PNG sizes and are cached', () => {
  const base = new URL('https://xyzzy-design.github.io/Learning-XYZ/');
  const html = fs.readFileSync('index.html', 'utf8');
  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  const worker = fs.readFileSync('service-worker.js', 'utf8');
  const icons = [...manifest.icons];
  for (const rel of ['icon', 'apple-touch-icon']) {
    const tag = html.split('\n').find(line => line.includes('rel="' + rel + '"'));
    assert.ok(tag, rel);
    icons.push({src: tag.match(/href="([^"]+)"/)[1], sizes: tag.match(/sizes="([^"]+)"/)[1]});
  }
  assert.ok(icons.some(icon => icon.purpose === 'maskable'));
  for (const {src, sizes} of icons) {
    const url = new URL(src, base);
    assert.ok(url.href.startsWith(base.href), src);
    const path = url.pathname.slice(base.pathname.length);
    const png = fs.readFileSync(path);
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), sizes);
    assert.ok(worker.includes("'./" + path + url.search + "'"), src);
  }
});
