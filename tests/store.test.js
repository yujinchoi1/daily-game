// Tests for js/store.js and js/router.js. Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import {
  setBackend, memoryBackend, load, save, exportAll, parseBackup, importAll,
} from '../js/store.js';
import { parseHash } from '../js/router.js';

test('save then load gives back the same value', () => {
  setBackend(memoryBackend());
  save('maths', { scores: [12, 15] });
  assert.deepEqual(load('maths'), { scores: [12, 15] });
  assert.equal(load('missing', 'fallback'), 'fallback');
});

test('export then import restores progress on a fresh device', () => {
  setBackend(memoryBackend());
  save('maths', { scores: [30] });
  save('vocab', { cards: { laconic: { interval: 6 } } });
  save('meta', { lastExport: 'device only' });
  const text = JSON.stringify(exportAll());

  // A new, empty device with some unrelated old progress
  setBackend(memoryBackend());
  save('sudoku', { played: [1, 2, 3] });
  importAll(parseBackup(text));

  assert.deepEqual(load('maths'), { scores: [30] });
  assert.deepEqual(load('vocab'), { cards: { laconic: { interval: 6 } } });
  assert.equal(load('sudoku'), null, 'old progress is replaced');
  assert.equal(load('meta'), null, 'device-only entries are not in backups');
});

test('parseBackup rejects files that are not backups', () => {
  assert.throws(() => parseBackup('hello'), /JSON/);
  assert.throws(() => parseBackup('{"some":"other file"}'), /not a Daily Game backup/);
  assert.throws(() => parseBackup('[1,2,3]'), /not a Daily Game backup/);
  assert.throws(
    () => parseBackup(JSON.stringify({ app: 'daily-game', version: 999, data: {} })),
    /newer version/,
  );
});

test('parseHash splits the address into path and parameters', () => {
  assert.deepEqual(parseHash(''), { path: '/', params: {} });
  assert.deepEqual(parseHash('#/maths'), { path: '/maths', params: {} });
  assert.deepEqual(parseHash('#/maths/play?seconds=60&mode=add'),
    { path: '/maths/play', params: { seconds: '60', mode: 'add' } });
});

test('the vendored KaTeX file loads and renders', () => {
  const require = createRequire(import.meta.url);
  const katex = require('../vendor/katex/katex.min.js');
  const html = katex.renderToString('\\frac{d}{dx}\\tan(2x) = 2\\sec^2(2x)', { throwOnError: true });
  assert.match(html, /katex/);
});
