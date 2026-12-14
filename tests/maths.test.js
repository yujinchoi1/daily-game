// Tests for the mental maths logic. Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  MODES, PRESETS, FOUR_OPERATIONS, makeQuestion, makeQuestionOf, isCorrect,
  buildQuestion, similarQuestion, makePracticeQuestion, questionKey, isValidQuestion,
  cleanRanges, cleanModes, modesText, relevantRanges, rangesText,
} from '../js/maths/questions.js';
import {
  rollingAverage, recentTrend, bestScore, judgeScore, summarise, roundsFor,
  loadMaths, addRound, saveSettings, groupOf, groupKey, groupText, skipStats, DEFAULT_SETTINGS,
  recordSkipProgress, skipList, practicePool, clearRounds,
} from '../js/maths/scores.js';
import { setBackend, memoryBackend, save } from '../js/store.js';

/** A repeatable source of "random" numbers, so a failing test fails the same way every time. */
function seededRng(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** Which mode a question belongs to, and its answer worked out again from the text alone. */
function readQuestion(question) {
  const t = question.text;
  let m;
  if ((m = t.match(/^(\d+) \+ (\d+)$/))) return { mode: 'add', expected: Number(m[1]) + Number(m[2]) };
  if ((m = t.match(/^(\d+) − (\d+)$/))) return { mode: 'sub', expected: Number(m[1]) - Number(m[2]) };
  if ((m = t.match(/^(\d+) × (\d+)$/))) return { mode: 'mul', expected: Number(m[1]) * Number(m[2]) };
  if ((m = t.match(/^(\d+) ÷ (\d+)$/))) return { mode: 'div', expected: Number(m[1]) / Number(m[2]) };
  if ((m = t.match(/^(\d+)²$/))) return { mode: 'square', expected: Number(m[1]) ** 2 };
  if ((m = t.match(/^([\d.]+)% of (\d+)$/))) return { mode: 'percent', expected: (Number(m[1]) * Number(m[2])) / 100 };
  if ((m = t.match(/^(\d+)\/(\d+)$/))) return { mode: 'fraction', expected: Number(m[1]) / Number(m[2]) };
  throw new Error(`Unrecognised question: ${t}`);
}

const decimalPlaces = (n) => (String(n).split('.')[1] ?? '').length;
const PRESET_LEVELS = ['easy', 'medium', 'hard'];

// ---------- questions ----------

test('every mode and difficulty gives correct, typeable answers', () => {
  const rng = seededRng(1);
  for (const mode of MODES) {
    for (const level of PRESET_LEVELS) {
      for (let i = 0; i < 500; i++) {
        const q = makeQuestionOf(mode.id, { level }, rng);
        const where = `${mode.id}/${level}: ${q.text}`;
        const { mode: seen, expected } = readQuestion(q);
        assert.equal(seen, mode.id, where);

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
  for (const mode of ['add', 'sub', 'mul', 'div', 'square']) {
    for (const level of PRESET_LEVELS) {
      for (let i = 0; i < 300; i++) {
        const q = makeQuestionOf(mode, { level }, rng);
        assert.ok(Number.isInteger(q.answer), `${mode}/${level}: ${q.text} = ${q.answer}`);
      }
    }
  }
});

test('percentage answers have at most one decimal place; easy and medium are whole', () => {
  const rng = seededRng(3);
  for (const level of PRESET_LEVELS) {
    for (let i = 0; i < 500; i++) {
      const q = makeQuestionOf('percent', { level }, rng);
      assert.ok(decimalPlaces(q.answer) <= (level === 'hard' ? 1 : 0), `${level}: ${q.text} = ${q.answer}`);
    }
  }
});

test('fractions are in lowest terms and below 1', () => {
  const rng = seededRng(4);
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  for (const level of PRESET_LEVELS) {
    for (let i = 0; i < 300; i++) {
      const { fraction, answer } = makeQuestionOf('fraction', { level }, rng);
      assert.equal(gcd(fraction.top, fraction.bottom), 1);
      assert.ok(answer > 0 && answer < 1);
    }
  }
});

test('a round mixes exactly the selected modes, and all of them come up', () => {
  const rng = seededRng(7);
  const selections = [['add'], ['add', 'sub'], ['mul', 'percent'], FOUR_OPERATIONS, MODES.map((m) => m.id)];
  for (const modes of selections) {
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      seen.add(readQuestion(makeQuestion({ modes, level: 'medium' }, rng)).mode);
    }
    assert.deepEqual([...seen].sort(), [...modes].sort(), `selection ${modes}`);
  }
});

test('numbers stay inside custom ranges; percentages and fractions follow the chosen preset', () => {
  const rng = seededRng(5);
  const custom = {
    add: { min: 50, max: 60 }, mulA: { min: 3, max: 4 }, mulB: { min: 7, max: 8 },
    square: { min: 20, max: 22 }, preset: 'easy',
  };
  const settings = { level: 'custom', custom };
  for (let i = 0; i < 200; i++) {
    const add = makeQuestionOf('add', settings, rng).text.match(/\d+/g).map(Number);
    assert.ok(add.every((n) => n >= 50 && n <= 60), `add ${add}`);
    const div = makeQuestionOf('div', settings, rng);
    assert.ok(div.answer >= 7 && div.answer <= 8, div.text);
    const sq = makeQuestionOf('square', settings, rng);
    assert.ok(sq.answer >= 400 && sq.answer <= 484, sq.text);
    // Easy fractions only use halves, quarters, fifths and tenths.
    const { fraction } = makeQuestionOf('fraction', settings, rng);
    assert.ok([2, 4, 5, 10].includes(fraction.bottom), `fraction /${fraction.bottom}`);
    // Easy percentages always give whole numbers.
    assert.ok(Number.isInteger(makeQuestionOf('percent', settings, rng).answer));
  }
});

test('the same question is not asked twice in a row', () => {
  const rng = seededRng(6);
  let previous = null;
  for (let i = 0; i < 300; i++) {
    const q = makeQuestion({ modes: ['square'], level: 'easy' }, rng, previous);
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
  const clean = cleanRanges({
    add: { min: 90, max: 10 }, mulA: { min: 0, max: 'abc' }, mulB: { min: -5, max: 99999 }, preset: 'silly',
  });
  assert.deepEqual(clean.add, { min: 10, max: 90 }, 'min and max are swapped into order');
  assert.equal(clean.mulA.min, 1, 'never 0, so division by zero cannot happen');
  assert.equal(clean.mulA.max, PRESETS.medium.mulA.max, 'text falls back to the default');
  assert.deepEqual(clean.mulB, { min: 1, max: 9999 });
  assert.deepEqual(clean.square, PRESETS.medium.square, 'missing ranges get defaults');
  assert.equal(clean.preset, 'medium', 'unknown preset falls back to medium');
});

test('modes are tidied into a standard order and named', () => {
  assert.deepEqual(cleanModes(['sub', 'nonsense', 'add', 'add']), ['add', 'sub']);
  assert.deepEqual(cleanModes(undefined), []);
  assert.equal(modesText(['sub', 'add']), 'Addition + Subtraction');
  assert.equal(modesText(['div', 'mul', 'sub', 'add']), 'All four operations');
  assert.equal(modesText(MODES.map((m) => m.id)), 'All modes');
});

test('relevantRanges keeps only what the chosen modes use', () => {
  const custom = cleanRanges({});
  assert.equal(relevantRanges(['add'], 'hard', custom), null, 'presets have no custom ranges');
  assert.deepEqual(Object.keys(relevantRanges(['add', 'sub'], 'custom', custom)), ['add']);
  assert.deepEqual(Object.keys(relevantRanges(['div'], 'custom', custom)), ['mulA', 'mulB']);
  assert.deepEqual(Object.keys(relevantRanges(['add', 'percent'], 'custom', custom)), ['add', 'preset']);
  assert.deepEqual(Object.keys(relevantRanges(['fraction'], 'custom', custom)), ['preset']);
  assert.equal(
    rangesText(relevantRanges(['add', 'mul', 'percent'], 'custom', custom)),
    'adding 2–100, multiplying 2–12 × 2–100, medium percentages and fractions',
  );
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

test('rounds are grouped by the exact mix of modes, difficulty and length', () => {
  setBackend(memoryBackend());
  assert.deepEqual(loadMaths(), { settings: DEFAULT_SETTINGS, rounds: [], skipped: {} });

  const base = { ...DEFAULT_SETTINGS, level: 'medium', seconds: 60 };
  const addOnly = { ...base, modes: ['add'] };
  const addSub = { ...base, modes: ['add', 'sub'] };
  addRound(addOnly, 30, 0, new Date('2026-12-01T10:00:00Z'));
  addRound(addSub, 25, 0, new Date('2026-12-02T10:00:00Z'));
  addRound({ ...addSub, modes: ['sub', 'add'] }, 27, 0, new Date('2026-12-03T10:00:00Z'));   // same mix, other order
  addRound({ ...addOnly, seconds: 120 }, 55, 0, new Date('2026-12-04T10:00:00Z'));
  addRound({ ...addOnly, level: 'hard' }, 12, 0, new Date('2026-12-05T10:00:00Z'));
  addRound(addOnly, 34, 0, new Date('2026-12-06T10:00:00Z'));
  saveSettings({ ...base, modes: ['mul'] });

  const { rounds, settings } = loadMaths();
  assert.deepEqual(settings.modes, ['mul']);
  assert.equal(rounds.length, 6, 'saving settings keeps the rounds');

  assert.deepEqual(roundsFor(rounds, groupOf(addOnly)).map((r) => r.score), [30, 34]);
  assert.deepEqual(roundsFor(rounds, groupOf(addSub)).map((r) => r.score), [25, 27]);
  assert.deepEqual(roundsFor(rounds, groupOf({ ...base, modes: ['sub'] })), [], 'a different mix is a different group');

  const summary = summarise(rounds);
  assert.equal(summary.length, 4);
  assert.deepEqual(
    summary.map((g) => [groupText(g).replace(' ', ' '), g.count, g.best]),
    [
      ['Addition · Medium · 60 s', 2, 34],
      ['Addition · Hard · 60 s', 1, 12],
      ['Addition · Medium · 120 s', 1, 55],
      ['Addition + Subtraction · Medium · 60 s', 2, 27],
    ],
    'most recently played group comes first',
  );
});

test('custom rounds are grouped by the ranges actually in use', () => {
  setBackend(memoryBackend());
  const custom = cleanRanges({ add: { min: 10, max: 50 } });
  const settings = { ...DEFAULT_SETTINGS, modes: ['add'], level: 'custom', seconds: 60, custom };

  addRound(settings, 20);
  // Changing a range that addition does not use must not start a new group ...
  addRound({ ...settings, custom: { ...custom, mulA: { min: 5, max: 9 }, preset: 'hard' } }, 22);
  // ... but changing the addition range must.
  addRound({ ...settings, custom: { ...custom, add: { min: 10, max: 500 } } }, 9);

  const { rounds } = loadMaths();
  assert.deepEqual(roundsFor(rounds, groupOf(settings)).map((r) => r.score), [20, 22]);
  assert.equal(summarise(rounds).length, 2);
  assert.deepEqual(rounds[0].ranges, { add: { min: 10, max: 50 } }, 'only the ranges in use are stored');
  assert.equal(groupText(rounds[0]).replace(' ', ' '), 'Addition · Custom (adding 10–50) · 60 s');

  // Presets ignore the custom ranges completely.
  assert.equal(groupKey(groupOf({ ...settings, level: 'hard' })), 'add|hard|60|');
});

test('rounds and settings saved by the first version of the app still load', () => {
  setBackend(memoryBackend());
  save('maths', {
    settings: { mode: 'mixed', level: 'hard', seconds: 120, customSeconds: 180, custom: PRESETS.medium },
    rounds: [
      { t: '2026-12-14T10:00:00.000Z', mode: 'add', level: 'medium', seconds: 60, score: 31 },
      { t: '2026-12-14T10:05:00.000Z', mode: 'mixed', level: 'medium', seconds: 60, score: 18 },
      { t: '2026-12-14T10:10:00.000Z', mode: 'mul', level: 'custom', seconds: 60, score: 14 },
    ],
  });

  const { settings, rounds } = loadMaths();
  assert.deepEqual(settings.modes, FOUR_OPERATIONS, 'the old Mixed mode becomes the four operations');
  assert.equal(settings.mode, undefined);
  assert.equal(settings.custom.preset, 'medium');
  assert.deepEqual(rounds.map((r) => r.modes), [['add'], FOUR_OPERATIONS, ['mul']]);
  assert.deepEqual(rounds.map((r) => r.score), [31, 18, 14]);

  // Old rounds join the matching new group ...
  addRound({ ...DEFAULT_SETTINGS, modes: ['add'] }, 33);
  assert.deepEqual(roundsFor(loadMaths().rounds, groupOf({ ...DEFAULT_SETTINGS, modes: ['add'] })).map((r) => r.score), [31, 33]);
  // ... except old custom rounds, whose ranges were never recorded.
  assert.match(groupText(rounds[2]), /Custom \(ranges not recorded\)/);
});

test('skips are saved with each round and summarised; old rounds count as none', () => {
  setBackend(memoryBackend());
  save('maths', { rounds: [{ t: '2026-12-01T10:00:00.000Z', mode: 'add', level: 'medium', seconds: 60, score: 30 }] });
  const settings = { ...DEFAULT_SETTINGS, modes: ['add'] };
  addRound(settings, 28, 3);
  addRound(settings, 31);          // no skips given: zero
  addRound(settings, 25, 6);

  const { rounds } = loadMaths();
  assert.deepEqual(rounds.map((r) => [r.score, r.skips]), [[30, 0], [28, 3], [31, 0], [25, 6]]);
  assert.deepEqual(roundsFor(rounds, groupOf(settings)).length, 4, 'skips do not change which group a round is in');
  assert.equal(bestScore(rounds), 31, 'skipped questions never add to the score');

  assert.deepEqual(skipStats(rounds), { recent: 2.25, total: 9 });
  assert.deepEqual(skipStats(rounds, 2), { recent: 3, total: 9 });
  assert.deepEqual(skipStats([]), { recent: null, total: 0 });
});

test('an empty mode selection is remembered rather than replaced', () => {
  setBackend(memoryBackend());
  saveSettings({ ...DEFAULT_SETTINGS, modes: [] });
  assert.deepEqual(loadMaths().settings.modes, []);
});

// ---------- skipped questions and practice rounds ----------

test('a question can be rebuilt exactly from its mode and numbers', () => {
  const rng = seededRng(31);
  for (const mode of MODES) {
    for (const level of PRESET_LEVELS) {
      for (let i = 0; i < 200; i++) {
        const q = makeQuestionOf(mode.id, { level }, rng);
        assert.equal(q.mode, mode.id);
        assert.ok(isValidQuestion(q.mode, q.parts));
        // What is saved (mode and parts) is enough to get the same question back.
        assert.deepEqual(buildQuestion(q.mode, JSON.parse(JSON.stringify(q.parts))), q);
      }
    }
  }
  assert.deepEqual(buildQuestion('mul', [19, 12]), { mode: 'mul', parts: [19, 12], text: '19 × 12', answer: 228 });
  assert.deepEqual(buildQuestion('sub', [12, 19]), { mode: 'sub', parts: [12, 19], text: '31 − 12', answer: 19 });
  assert.equal(questionKey('mul', [19, 12]), questionKey('mul', [12, 19]), '19 × 12 and 12 × 19 are one question');
  assert.notEqual(questionKey('div', [19, 12]), questionKey('div', [12, 19]), '228 ÷ 19 and 228 ÷ 12 are not');
  assert.ok(!isValidQuestion('mixed', [1, 2]) && !isValidQuestion('add', [1]) && !isValidQuestion('div', [0, 5]));
});

test('similar questions are the same kind with nearby numbers, and always correct', () => {
  const rng = seededRng(32);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const q = similarQuestion('mul', [19, 12], rng);
    const [a, b] = q.parts;
    assert.equal(q.mode, 'mul');
    assert.ok(Math.abs(a - 19) <= 2 && Math.abs(b - 12) <= 2, q.text);
    assert.notEqual(q.text, '19 × 12', 'a similar question is never the original');
    assert.equal(q.answer, a * b);
    seen.add(q.text);
  }
  // The neighbours named in the request all come up.
  for (const text of ['18 × 13', '19 × 14', '21 × 12']) assert.ok(seen.has(text), `${text} never appeared`);

  // Every mode: the right kind, a correct and typeable answer, numbers that stay sensible.
  for (const mode of MODES) {
    for (const level of PRESET_LEVELS) {
      for (let i = 0; i < 300; i++) {
        const original = makeQuestionOf(mode.id, { level }, rng);
        const q = similarQuestion(original.mode, original.parts, rng);
        const where = `${original.text} -> ${q.text}`;
        const { mode: seenMode, expected } = readQuestion(q);
        assert.equal(seenMode, mode.id, where);
        const tolerance = q.note?.includes('3 d.p.') ? 0.0005 + 1e-9 : 1e-9;
        assert.ok(Math.abs(q.answer - expected) <= tolerance, where);
        assert.ok(q.answer >= 0 && decimalPlaces(q.answer) <= 4, where);
        assert.ok(isCorrect(String(q.answer), q.answer), where);
        if (['add', 'sub', 'mul', 'div', 'square'].includes(mode.id)) assert.ok(Number.isInteger(q.answer), where);
        if (mode.id === 'percent') assert.ok(decimalPlaces(q.answer) <= 1 && q.parts[1] % 20 === 0, where);
        if (mode.id === 'fraction') {
          assert.equal(q.parts[1], original.parts[1], 'same bottom number');
          assert.ok(q.answer > 0 && q.answer < 1, where);
        }
      }
    }
  }
});

test('a practice round asks the skipped questions and their neighbours, and nothing else', () => {
  const rng = seededRng(33);
  const pool = [
    { mode: 'mul', parts: [19, 12], weight: 5 },
    { mode: 'fraction', parts: [5, 6], weight: 1 },
  ];
  let exactMul = 0;
  let nearMul = 0;
  let fractions = 0;
  let previous = null;
  for (let i = 0; i < 600; i++) {
    const q = makePracticeQuestion(pool, rng, previous);
    assert.notEqual(q.text, previous, 'never the same question twice in a row');
    previous = q.text;
    if (q.mode === 'fraction') {
      fractions += 1;
      assert.equal(q.parts[1], 6, 'fractions stay sixths');
    } else {
      assert.equal(q.mode, 'mul');
      assert.ok(Math.abs(q.parts[0] - 19) <= 2 && Math.abs(q.parts[1] - 12) <= 2, q.text);
      if (q.text === '19 × 12') exactMul += 1; else nearMul += 1;
    }
  }
  assert.ok(exactMul > 100 && nearMul > 100, `skipped itself ${exactMul}, similar ${nearMul}`);
  assert.ok(fractions > 30 && fractions < 250, `the heavier question comes up more: ${fractions} fractions of 600`);

  // A single skipped question is enough for a varied round.
  const one = [{ mode: 'square', parts: [17], weight: 1 }];
  const texts = new Set();
  for (let i = 0; i < 100; i++) texts.add(makePracticeQuestion(one, rng).text);
  assert.deepEqual([...texts].sort(), ['15²', '16²', '17²', '18²', '19²']);
});

test('skipped questions are remembered, counted, and marked when later answered', () => {
  setBackend(memoryBackend());
  const mul = buildQuestion('mul', [19, 12]);
  const sameOtherWay = buildQuestion('mul', [12, 19]);
  const frac = buildQuestion('fraction', [5, 6]);
  const neverSkipped = buildQuestion('add', [3, 4]);

  recordSkipProgress([mul, frac], [], new Date('2026-12-10T10:00:00Z'));
  recordSkipProgress([sameOtherWay], [], new Date('2026-12-11T10:00:00Z'));          // counts with 19 × 12
  recordSkipProgress([], [mul, neverSkipped], new Date('2026-12-12T10:00:00Z'));     // answered this time

  const { skipped } = loadMaths();
  assert.deepEqual(Object.keys(skipped).sort(), ['fraction:5,6', 'mul:12,19']);
  assert.deepEqual(skipped['mul:12,19'], { mode: 'mul', parts: [19, 12], count: 2, right: 1, last: '2026-12-11T10:00:00.000Z' });

  const list = skipList(skipped);
  assert.deepEqual(list.map((item) => [item.text, item.answer, item.count, item.right]),
    [['19 × 12', 228, 2, 1], ['5/6', 0.833, 1, 0]], 'most skipped first');

  // Practice favours what is still being skipped more than answered.
  assert.deepEqual(practicePool(skipped), [
    { mode: 'mul', parts: [19, 12], weight: 3 },
    { mode: 'fraction', parts: [5, 6], weight: 3 },
  ]);
  recordSkipProgress([], [frac]);
  assert.equal(practicePool(loadMaths().skipped)[1].weight, 1, 'answered as often as skipped: still included, less often');

  // Saving settings or a round keeps the list; Reset stats clears it.
  saveSettings({ ...DEFAULT_SETTINGS, modes: ['mul'] });
  addRound({ ...DEFAULT_SETTINGS, modes: ['mul'] }, 20, 1);
  assert.equal(Object.keys(loadMaths().skipped).length, 2);
  clearRounds();
  assert.deepEqual(loadMaths().skipped, {});
  assert.deepEqual(loadMaths().rounds, []);
  assert.deepEqual(loadMaths().settings.modes, ['mul']);
});

test('a damaged skipped list in saved data is tidied when loaded', () => {
  setBackend(memoryBackend());
  save('maths', { skipped: {
    good: { mode: 'square', parts: [17], count: 2 },
    badMode: { mode: 'mixed', parts: [1, 2], count: 1 },
    badParts: { mode: 'add', parts: ['x'], count: 1 },
    empty: null,
  } });
  assert.deepEqual(loadMaths().skipped, { 'square:17': { mode: 'square', parts: [17], count: 2, right: 0, last: null } });
});
