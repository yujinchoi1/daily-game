// Tests for the mental maths logic. Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  MODES, PRESETS, makeQuestion, isCorrect, cleanRanges, supportsCustom, describeLevel,
} from '../js/maths/questions.js';
import {
  rollingAverage, recentTrend, bestScore, judgeScore, summarise, roundsFor,
  loadMaths, addRound, saveSettings, DEFAULT_SETTINGS,
} from '../js/maths/scores.js';
import { setBackend, memoryBackend } from '../js/store.js';

/** A repeatable source of "random" numbers, so a failing test fails the same way every time. */
function seededRng(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** Work out the answer again from the question text, independently of the generator. */
function solveFromText(question) {
  const t = question.text;
  let m;
  if ((m = t.match(/^(\d+) \+ (\d+)$/))) return Number(m[1]) + Number(m[2]);
  if ((m = t.match(/^(\d+) − (\d+)$/))) return Number(m[1]) - Number(m[2]);
  if ((m = t.match(/^(\d+) × (\d+)$/))) return Number(m[1]) * Number(m[2]);
  if ((m = t.match(/^(\d+) ÷ (\d+)$/))) return Number(m[1]) / Number(m[2]);
  if ((m = t.match(/^(\d+)²$/))) return Number(m[1]) ** 2;
  if ((m = t.match(/^([\d.]+)% of (\d+)$/))) return (Number(m[1]) * Number(m[2])) / 100;
  if ((m = t.match(/^(\d+)\/(\d+)$/))) return Number(m[1]) / Number(m[2]);
  throw new Error(`Unrecognised question: ${t}`);
}

const decimalPlaces = (n) => (String(n).split('.')[1] ?? '').length;

test('every mode and difficulty gives correct, typeable answers', () => {
  const rng = seededRng(1);
  for (const mode of MODES) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let i = 0; i < 500; i++) {
        const q = makeQuestion({ mode: mode.id, level }, rng);
        const where = `${mode.id}/${level}: ${q.text}`;
        const expected = solveFromText(q);

        // Recurring fractions are rounded to 3 places; everything else is exact.
        const tolerance = q.note?.includes('3 d.p.') ? 0.0005 + 1e-9 : 1e-9;
        assert.ok(Math.abs(q.answer - expected) <= tolerance, `${where} = ${q.answer}, expected ${expected}`);

        assert.ok(q.answer >= 0, `${where}: answer is negative`);
        assert.ok(decimalPlaces(q.answer) <= 4, `${where}: answer ${q.answer} has too many decimals`);
        // Typing the answer exactly as printed must be accepted.
        assert.ok(isCorrect(String(q.answer), q.answer), `${where}: typed answer rejected`);
      }
    }
  }
});

test('whole-number modes never need a decimal point', () => {
  const rng = seededRng(2);
  for (const mode of ['add', 'sub', 'mul', 'div', 'mixed', 'square']) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let i = 0; i < 300; i++) {
        const q = makeQuestion({ mode, level }, rng);
        assert.ok(Number.isInteger(q.answer), `${mode}/${level}: ${q.text} = ${q.answer}`);
      }
    }
  }
});

test('percentage answers have at most one decimal place; easy and medium are whole', () => {
  const rng = seededRng(3);
  for (const level of ['easy', 'medium', 'hard']) {
    for (let i = 0; i < 500; i++) {
      const q = makeQuestion({ mode: 'percent', level }, rng);
      assert.ok(decimalPlaces(q.answer) <= (level === 'hard' ? 1 : 0), `${level}: ${q.text} = ${q.answer}`);
    }
  }
});

test('fractions are in lowest terms and below 1', () => {
  const rng = seededRng(4);
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  for (const level of ['easy', 'medium', 'hard']) {
    for (let i = 0; i < 300; i++) {
      const { fraction, answer } = makeQuestion({ mode: 'fraction', level }, rng);
      assert.equal(gcd(fraction.top, fraction.bottom), 1);
      assert.ok(answer > 0 && answer < 1);
    }
  }
});

test('numbers stay inside the chosen ranges, including custom ones', () => {
  const rng = seededRng(5);
  const custom = { add: { min: 50, max: 60 }, mulA: { min: 3, max: 4 }, mulB: { min: 7, max: 8 }, square: { min: 20, max: 22 } };
  for (let i = 0; i < 200; i++) {
    const add = makeQuestion({ mode: 'add', level: 'custom', custom }, rng).text.match(/\d+/g).map(Number);
    assert.ok(add.every((n) => n >= 50 && n <= 60), `add ${add}`);
    const div = makeQuestion({ mode: 'div', level: 'custom', custom }, rng);
    assert.ok(div.answer >= 7 && div.answer <= 8, div.text);
    const sq = makeQuestion({ mode: 'square', level: 'custom', custom }, rng);
    assert.ok(sq.answer >= 400 && sq.answer <= 484, sq.text);
  }
});

test('the same question is not asked twice in a row', () => {
  const rng = seededRng(6);
  let previous = null;
  for (let i = 0; i < 300; i++) {
    const q = makeQuestion({ mode: 'square', level: 'easy' }, rng, previous);
    assert.notEqual(q.text, previous);
    previous = q.text;
  }
});

test('isCorrect compares typed text as a number', () => {
  assert.ok(isCorrect('85', 85));
  assert.ok(isCorrect('.375', 0.375));
  assert.ok(isCorrect('0.375', 0.375));
  assert.ok(isCorrect('0', 0));
  assert.ok(!isCorrect('', 0), 'nothing typed is not an answer');
  assert.ok(!isCorrect('.', 0));
  assert.ok(!isCorrect('8', 85), 'a partly typed answer does not count');
  assert.ok(!isCorrect('0.37', 0.375));
});

test('cleanRanges repairs bad custom input', () => {
  const clean = cleanRanges({ add: { min: 90, max: 10 }, mulA: { min: 0, max: 'abc' }, mulB: { min: -5, max: 99999 } });
  assert.deepEqual(clean.add, { min: 10, max: 90 }, 'min and max are swapped into order');
  assert.equal(clean.mulA.min, 1, 'never 0, so division by zero cannot happen');
  assert.equal(clean.mulA.max, PRESETS.medium.mulA.max, 'text falls back to the default');
  assert.deepEqual(clean.mulB, { min: 1, max: 9999 });
  assert.deepEqual(clean.square, PRESETS.medium.square, 'missing ranges get defaults');
});

test('custom difficulty is offered only where it makes sense, and every level has a description', () => {
  assert.ok(supportsCustom('add') && supportsCustom('mixed') && supportsCustom('square'));
  assert.ok(!supportsCustom('percent') && !supportsCustom('fraction'));
  for (const mode of MODES) {
    for (const level of ['easy', 'medium', 'hard', 'custom']) {
      assert.ok(describeLevel(mode.id, level, PRESETS.medium).length > 5);
    }
  }
});

// ---------- scores ----------

test('rollingAverage averages each round with the ones before it', () => {
  assert.deepEqual(rollingAverage([10, 20, 30], 2), [10, 15, 25]);
  assert.deepEqual(rollingAverage([10, 20, 30, 40, 50, 60], 5), [10, 15, 20, 25, 30, 40]);
  assert.deepEqual(rollingAverage([]), []);
});

test('one bad round barely moves the rolling average', () => {
  const averages = rollingAverage([40, 41, 39, 40, 12], 5);
  assert.ok(averages.at(-1) > 34, 'average stays near 40 despite the 12');
});

test('recentTrend compares the latest rounds with the ones before', () => {
  assert.deepEqual(recentTrend([]), { recent: null, change: null });
  assert.deepEqual(recentTrend([10, 20]), { recent: 15, change: null });
  const trend = recentTrend([10, 10, 10, 10, 10, 20, 20, 20, 20, 20]);
  assert.deepEqual(trend, { recent: 20, change: 10 });
});

test('judgeScore recognises a first round, a new best, an equal best and a lower score', () => {
  const earlier = [{ score: 30 }, { score: 38 }];
  assert.deepEqual(judgeScore([], 12), { kind: 'first', previousBest: null });
  assert.deepEqual(judgeScore(earlier, 41), { kind: 'best', previousBest: 38 });
  assert.deepEqual(judgeScore(earlier, 38), { kind: 'equal', previousBest: 38 });
  assert.deepEqual(judgeScore(earlier, 20), { kind: 'below', previousBest: 38 });
  assert.equal(bestScore(earlier), 38);
});

test('rounds are saved, grouped by settings and summarised', () => {
  setBackend(memoryBackend());
  assert.deepEqual(loadMaths(), { settings: DEFAULT_SETTINGS, rounds: [] });

  const a = { mode: 'add', level: 'medium', seconds: 60 };
  const b = { mode: 'mul', level: 'hard', seconds: 120 };
  addRound({ ...a, score: 30 }, new Date('2026-12-01T10:00:00Z'));
  addRound({ ...b, score: 11 }, new Date('2026-12-02T10:00:00Z'));
  addRound({ ...a, score: 34 }, new Date('2026-12-03T10:00:00Z'));
  saveSettings({ ...DEFAULT_SETTINGS, mode: 'mul' });

  const { rounds, settings } = loadMaths();
  assert.equal(settings.mode, 'mul');
  assert.equal(rounds.length, 3, 'saving settings keeps the rounds');
  assert.deepEqual(roundsFor(rounds, a).map((r) => r.score), [30, 34]);
  // Same mode and difficulty but a different length is a different group.
  assert.deepEqual(roundsFor(rounds, { ...a, seconds: 120 }), []);

  const summary = summarise(rounds);
  assert.equal(summary.length, 2);
  assert.deepEqual(
    { ...summary[0] },
    { ...a, count: 2, best: 34, recent: 32, lastPlayed: '2026-12-03T10:00:00.000Z' },
    'most recently played group comes first',
  );
});
