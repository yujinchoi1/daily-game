// Tests for the offline (PWA) set-up. Run with:  npm test
//
// The most important one checks that precache-list.js is up to date. If it fails,
// run "npm run precache" and then "npm test" again.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

import { buildPrecache, precacheFileText } from '../tools/update-precache.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url));

test('precache-list.js is up to date (if not: npm run precache)', () => {
  const expected = precacheFileText(buildPrecache());
  assert.ok(exists('precache-list.js'), 'precache-list.js is missing. Run: npm run precache');
  assert.equal(read('precache-list.js'), expected,
    'A file of the app was added, removed or changed since precache-list.js was written. Run: npm run precache');
});

test('everything the app loads is saved for offline use', () => {
  const { files } = buildPrecache();
  assert.ok(files.every(exists), 'a listed file does not exist');

  // Every stylesheet, script and icon named in index.html.
  const html = read('index.html');
  const linked = [...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).filter((path) => !path.startsWith('http'));
  for (const path of linked) assert.ok(files.includes(path), `index.html uses ${path}, which is not in the list`);

  // Every module, the data files, and the pieces that are only loaded when needed.
  for (const needed of [
    'js/main.js', 'js/sudoku/worker.js', 'js/sudoku/generator.js',
    'data/vocab-general.json', 'data/vocab-business.json', 'data/sudoku-bank.json',
    'vendor/katex/katex.min.js', 'vendor/katex/katex.min.css', 'vendor/katex/fonts/KaTeX_Main-Regular.woff2',
    'manifest.webmanifest', 'icons/apple-touch-icon.png',
  ]) {
    assert.ok(files.includes(needed), `${needed} is not in the list`);
  }

  // Every font the KaTeX stylesheet can ask for (in the .woff2 form browsers use).
  const fonts = [...read('vendor/katex/katex.min.css').matchAll(/url\(fonts\/([^)]+\.woff2)\)/g)].map((m) => `vendor/katex/fonts/${m[1]}`);
  assert.ok(fonts.length >= 15);
  for (const font of fonts) assert.ok(files.includes(font), `${font} is not in the list`);

  // Nothing private or pointless is shipped to the cache.
  assert.ok(!files.some((path) => /node_modules|\.DS_Store|\.git|tests\/|tools\//.test(path)));
});

test('every import in the app points at a file that is saved for offline use', () => {
  const { files } = buildPrecache();
  for (const file of files.filter((path) => path.startsWith('js/') && path.endsWith('.js'))) {
    const folder = file.slice(0, file.lastIndexOf('/') + 1);
    for (const [, target] of read(file).matchAll(/from '(\.[^']+)'/g)) {
      // Turn "../ui/dom.js" seen from js/maths/ into "js/ui/dom.js".
      const resolved = new URL(target, `http://x/${folder}`).pathname.slice(1);
      assert.ok(files.includes(resolved), `${file} imports ${target}, which is not in the list`);
    }
  }
});

test('the manifest is valid and its icons exist', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.name, 'Daily Game');
  assert.equal(manifest.display, 'standalone');
  // Relative addresses, so the app works under /daily-game/ on GitHub Pages.
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'));
  for (const icon of manifest.icons) assert.ok(exists(icon.src), `${icon.src} is missing`);
});

test('the page and the service worker are wired together', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/);
  assert.match(read('js/pwa.js'), /serviceWorker\.register\('sw\.js'/);
  assert.match(read('js/main.js'), /startPwa\(\)/);
  const worker = read('sw.js');
  assert.match(worker, /importScripts\('precache-list\.js'\)/);
  // No absolute addresses anywhere: they would break under /daily-game/.
  assert.ok(!/['"]\/(?!\/)[a-z]/.test(read('precache-list.js')), 'paths in precache-list.js must be relative');
});
