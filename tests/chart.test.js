// Tests for the axis numbers used by js/ui/linechart.js. Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { niceScale } from '../js/ui/linechart.js';

test('niceScale picks round numbers that cover the data', () => {
  assert.deepEqual(niceScale(23, 41), { min: 20, max: 45, ticks: [20, 25, 30, 35, 40, 45] });
  assert.deepEqual(niceScale(0, 100), { min: 0, max: 100, ticks: [0, 50, 100] });
});

test('niceScale copes with a single value and keeps whole-number steps', () => {
  const single = niceScale(17, 17, { wholeNumbers: true });
  assert.ok(single.min < 17 && single.max > 17);
  assert.ok(single.ticks.every(Number.isInteger));

  const narrow = niceScale(10, 12, { wholeNumbers: true });
  assert.deepEqual(narrow.ticks, [10, 11, 12]);
});

test('niceScale handles decimals without rounding errors', () => {
  assert.deepEqual(niceScale(0.2, 0.9).ticks, [0.2, 0.4, 0.6, 0.8, 1]);
});
