// Tests for the calculus questions. Run with:  npm test
//
// Every template is tried with 200 different sets of random numbers. For each one the test
// checks, using numbers rather than algebra:
//   - the "correct" answer really is the derivative or integral of the question
//   - none of the wrong options is accidentally also correct
//   - the four options are all different
//   - every piece of maths shown (question, options, worked solution) is valid LaTeX

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import {
  x, add, sub, neg, mul, div, pow, frac, sin, cos, sec, exp, ln, lnabs, arctan, sqrt, tex, evaluate,
} from '../js/calculus/expr.js';
import {
  generate, randomQuestion, makeRng, samplePoints, TOPICS, KINDS, LEVELS, MISSING_C,
} from '../js/calculus/generator.js';
import { ALL_TEMPLATES } from '../js/calculus/templates/index.js';
import {
  recordAnswer, topicTable, accuracySeries, loadCalculus, DEFAULT_SETTINGS,
} from '../js/calculus/progress.js';
import { setBackend, memoryBackend } from '../js/store.js';

const katex = createRequire(import.meta.url)('../vendor/katex/katex.min.js');

const SEEDS = 200;

// ---------- tools used by the checks ----------

/**
 * The slope of an expression at a point, by a five-point formula. This is deliberately a
 * different method from the one in generator.js, so the test does not share its blind spots.
 */
function slope(expression, at, h = 1e-3) {
  const f = (v) => evaluate(expression, v);
  return (-f(at + 2 * h) + 8 * f(at + h) - 8 * f(at - h) + f(at - 2 * h)) / (12 * h);
}

const close = (a, b, tolerance = 1e-5) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

/** Throws if a piece of LaTeX cannot be drawn. */
function assertRenders(latex, where) {
  try {
    katex.renderToString(latex, { throwOnError: true, strict: 'error' });
  } catch (error) {
    assert.fail(`${where}: LaTeX does not render: ${latex}\n${error.message}`);
  }
}

/** Check a sentence that has $maths$ inside it. */
function assertTextRenders(text, where) {
  assert.equal(typeof text, 'string', `${where}: must be text`);
  const parts = text.split('$');
  assert.equal(parts.length % 2, 1, `${where}: unmatched $ in "${text}"`);
  parts.forEach((part, i) => { if (i % 2 === 1) assertRenders(part, where); });
}

// ---------- expr.js ----------

test('expressions are written in the usual way', () => {
  const cases = [
    [mul(2, pow(sec(mul(2, x)), 2)), '2\\sec^{2}(2x)'],
    [mul(x, pow(x, 2)), 'x^{3}'],
    [div(pow(x, 3), 3), '\\frac{x^{3}}{3}'],
    [add(mul(3, pow(x, 4)), mul(-2, x), 5), '3x^{4} - 2x + 5'],
    [sub(1, pow(x, 2)), '1 - x^{2}'],
    [sub(x, sub(pow(x, 2), 1)), 'x - x^{2} + 1'],
    [div(1, sqrt(sub(1, pow(x, 2)))), '\\frac{1}{\\sqrt{1 - x^{2}}}'],
    [mul(sin(x), exp(mul(2, x)), x, 2), '2xe^{2x}\\sin(x)'],
    [mul(add(pow(x, 2), 1), cos(x)), '(x^{2} + 1)\\cos(x)'],
    [mul(frac(1, 2), lnabs(add(mul(2, x), 1))), '\\frac{1}{2}\\ln\\left|2x + 1\\right|'],
    [mul(frac(1, 3), arctan(div(x, 3))), '\\frac{1}{3}\\arctan\\left(\\frac{x}{3}\\right)'],
    [neg(div(cos(mul(2, x)), 2)), '-\\frac{1}{2}\\cos(2x)'],
    [div(-2, pow(x, 3)), '-\\frac{2}{x^{3}}'],
    [pow(ln(x), 2), '(\\ln(x))^{2}'],
    [pow(x, frac(1, 2)), '\\sqrt{x}'],
    [mul(0, x), '0'],
    [mul(1, x), 'x'],
    [div(1, div(1, x)), 'x'],
  ];
  for (const [expression, expected] of cases) {
    assert.equal(tex(expression), expected);
    assertRenders(tex(expression), 'expr');
  }
});

test('expressions give the right numbers', () => {
  const at = 0.5;
  assert.ok(close(evaluate(mul(2, pow(sec(mul(2, x)), 2)), at), 2 / Math.cos(1) ** 2));
  assert.ok(close(evaluate(sub(mul(x, exp(x)), exp(x)), at), 0.5 * Math.exp(0.5) - Math.exp(0.5)));
  assert.ok(close(evaluate(div(sub(mul(add(x, 1), 2), mul(2, x)), pow(add(x, 1), 2)), at), 2 / 2.25));
  assert.ok(close(evaluate(lnabs(sub(x, 1)), at), Math.log(0.5)));
  assert.ok(close(evaluate(mul(frac(2, 3), pow(x, frac(3, 2))), at), (2 / 3) * 0.5 ** 1.5));
  assert.throws(() => frac(1, 0));
  assert.throws(() => mul(0.5, x), /whole numbers/);
});

// ---------- the template collection as a whole ----------

test('templates have unique ids and valid labels', () => {
  const ids = ALL_TEMPLATES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'template ids must be unique');
  for (const t of ALL_TEMPLATES) {
    assert.ok(KINDS.some((k) => k.id === t.kind), `${t.id}: kind ${t.kind}`);
    assert.ok(LEVELS.some((l) => l.id === t.level), `${t.id}: level ${t.level}`);
    const topic = TOPICS.find((entry) => entry.id === t.topic);
    assert.ok(topic, `${t.id}: unknown topic ${t.topic}`);
    assert.equal(topic.kind, t.kind, `${t.id}: topic ${t.topic} belongs to the other kind`);
  }
});

test('there are enough templates: every topic and every level is covered', () => {
  for (const topic of TOPICS) {
    const count = ALL_TEMPLATES.filter((t) => t.topic === topic.id).length;
    assert.ok(count >= 2, `topic ${topic.id} has ${count} templates, needs at least 2`);
  }
  for (const kind of KINDS) {
    for (const level of LEVELS) {
      const count = ALL_TEMPLATES.filter((t) => t.kind === kind.id && t.level === level.id).length;
      assert.ok(count >= 5, `${kind.id}/${level.id} has ${count} templates, needs at least 5`);
    }
  }
  assert.ok(ALL_TEMPLATES.length >= 40, `only ${ALL_TEMPLATES.length} templates`);
});

// ---------- every template, many times over ----------

for (const template of ALL_TEMPLATES) {
  test(`template ${template.id}`, () => {
    const points = samplePoints(template.domain);
    const isIntegral = template.kind === 'integral';
    let made = 0;
    let correctLongest = 0;
    let correctShortest = 0;
    const survived = new Map();   // how often each wrong option (by position) was usable
    const seenPrompts = new Set();

    for (let seed = 1; seed <= SEEDS; seed++) {
      const where = `${template.id} (seed ${seed})`;
      const built = template.build(makeRng(seed));

      // --- the raw template output ---
      assert.ok(built.wrong.length >= 4, `${where}: give at least 4 wrong options (three are picked)`);
      assert.ok(built.steps.length >= 2, `${where}: the worked solution needs at least 2 steps`);
      built.steps.forEach((step) => assertTextRenders(step, `${where} step`));
      for (const wrong of built.wrong) {
        assert.ok(wrong.mistake && wrong.mistake.length >= 15, `${where}: every wrong option needs a "mistake" sentence`);
        assert.match(wrong.mistake, /[.!?]$/, `${where}: mistake should be a full sentence: "${wrong.mistake}"`);
        assertTextRenders(wrong.mistake, `${where} mistake`);
      }

      // --- the correct answer is correct, at every sample point ---
      for (const point of points) {
        const fValue = evaluate(built.f, point);
        const answerValue = evaluate(built.answer, point);
        assert.ok(Number.isFinite(fValue) && Number.isFinite(answerValue),
          `${where}: undefined at x = ${point}; set a "domain" where everything is defined`);
        const [expected, actual] = isIntegral
          ? [fValue, slope(built.answer, point)]      // d/dx of the answer must give back f
          : [slope(built.f, point), answerValue];     // the answer must be the slope of f
        assert.ok(close(expected, actual),
          `${where}: answer ${tex(built.answer)} is wrong for ${tex(built.f)} at x = ${point} (${expected} vs ${actual})`);
      }

      // --- the finished question ---
      const question = generate(template, makeRng(seed));
      if (!question) continue;
      made += 1;
      seenPrompts.add(question.promptTex);

      assertRenders(question.promptTex, `${where} prompt`);
      assertRenders(question.answerTex, `${where} answer`);
      assert.equal(question.options.length, 4, where);
      assert.equal(question.options.filter((o) => o.correct).length, 1, `${where}: exactly one correct option`);
      assert.equal(new Set(question.options.map((o) => o.tex)).size, 4, `${where}: two options look the same`);

      for (const option of question.options) {
        assertRenders(option.tex, `${where} option`);
        if (option.correct) {
          assert.equal(option.hasC, isIntegral, `${where}: the correct integral must end in + C`);
          continue;
        }
        assert.ok(option.mistake, `${where}: wrong option without an explanation`);

        // A wrong option must not be accidentally right. Its values (derivatives) or its
        // slope (integrals) must differ from the truth at one sample point at least.
        const matchesEverywhere = points.every((point) => (isIntegral
          ? close(slope(option.expr, point), evaluate(built.f, point))
          : close(evaluate(option.expr, point), slope(built.f, point))));
        if (isIntegral && !option.hasC && matchesEverywhere) {
          // The one allowed exception: right apart from the missing + C, and labelled as such.
          assert.equal(option.mistake, MISSING_C, where);
        } else {
          assert.ok(!matchesEverywhere, `${where}: wrong option ${option.tex} is actually correct`);
        }
      }

      // Wrong options must also differ from each other as functions, not just in how they look.
      const wrongOnes = question.options.filter((o) => !o.correct);
      for (let i = 0; i < wrongOnes.length; i++) {
        for (let j = i + 1; j < wrongOnes.length; j++) {
          const [a, b] = [wrongOnes[i], wrongOnes[j]];
          if (a.hasC !== b.hasC) continue;   // the with/without + C pair is meant to match
          const identical = points.every((point) => close(evaluate(a.expr, point), evaluate(b.expr, point)));
          assert.ok(!identical, `${where}: options ${a.tex} and ${b.tex} are the same function`);
        }
      }

      // Notes for the checks after the loop.
      const lengths = question.options.map((o) => o.tex.length);
      const correctLength = question.options.find((o) => o.correct).tex.length;
      if (lengths.filter((l) => l >= correctLength).length === 1) correctLongest += 1;
      if (lengths.filter((l) => l <= correctLength).length === 1) correctShortest += 1;
      built.wrong.forEach((wrong, i) => {
        if (question.options.some((o) => !o.correct && tex(o.expr) === tex(wrong.expr))) {
          survived.set(i, (survived.get(i) ?? 0) + 1);
        }
      });
    }

    assert.ok(made >= SEEDS * 0.95, `${template.id}: only ${made} of ${SEEDS} tries produced a question`);
    assert.ok(seenPrompts.size >= 4, `${template.id}: only ${seenPrompts.size} different questions; use more random numbers`);

    // The right answer must not stand out by its length.
    assert.ok(correctLongest < made * 0.8, `${template.id}: the correct option is the longest ${correctLongest} times out of ${made}`);
    assert.ok(correctShortest < made * 0.8, `${template.id}: the correct option is the shortest ${correctShortest} times out of ${made}`);

    // Every wrong option the template offers should actually get used.
    const sample = template.build(makeRng(1));
    sample.wrong.forEach((wrong, i) => {
      assert.ok((survived.get(i) ?? 0) > 0, `${template.id}: wrong option ${i} (${tex(wrong.expr)}) is never usable`);
    });
  });
}

test('integral questions sometimes test the + C, without giving the answer away', () => {
  const integrals = ALL_TEMPLATES.filter((t) => t.kind === 'integral');
  let traps = 0;
  let plain = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const question = randomQuestion(integrals, { kinds: ['integral'], levels: ['easy', 'medium', 'hard'] }, makeRng(seed));
    const withC = question.options.filter((o) => o.hasC).length;
    if (withC === 4) { plain += 1; continue; }
    traps += 1;
    assert.equal(withC, 2, 'a + C question has two options with it and two without');
    assert.ok(question.options.find((o) => o.correct).hasC);
    // Each option without + C has a twin with it, so the missing constant alone decides nothing.
    for (const bare of question.options.filter((o) => !o.hasC)) {
      assert.ok(question.options.some((o) => o.hasC && tex(o.expr) === tex(bare.expr)));
    }
  }
  assert.ok(traps > 60 && plain > 200, `${traps} with the + C test, ${plain} without`);
});

test('randomQuestion respects the chosen kinds and levels', () => {
  const rng = makeRng(5);
  for (let i = 0; i < 100; i++) {
    const question = randomQuestion(ALL_TEMPLATES, { kinds: ['derivative'], levels: ['medium'] }, rng);
    assert.equal(question.kind, 'derivative');
    assert.equal(question.level, 'medium');
  }
  assert.equal(randomQuestion(ALL_TEMPLATES, { kinds: [], levels: ['easy'] }, rng), null);
});

// ---------- progress.js ----------

test('answers are saved and summarised by topic, weakest first', () => {
  setBackend(memoryBackend());
  assert.deepEqual(loadCalculus(), { settings: DEFAULT_SETTINGS, answers: [] });

  const answer = (topic, ok, day) => recordAnswer(
    { templateId: 't', topic, kind: topic.startsWith('d') ? 'derivative' : 'integral', level: 'easy' },
    ok, new Date(`2026-12-${day}T10:00:00`),
  );
  answer('d-chain', true, '01'); answer('d-chain', true, '01'); answer('d-chain', false, '02'); answer('d-chain', true, '03');
  answer('i-parts', false, '01'); answer('i-parts', false, '03'); answer('i-parts', true, '03');
  answer('d-power', true, '02');

  const { answers } = loadCalculus();
  assert.equal(answers.length, 8);

  const table = topicTable(answers, new Date('2026-12-10T10:00:00'));
  assert.deepEqual(table.map((row) => [row.topic, row.count, row.correct, row.accuracy, row.daysSince]), [
    ['i-parts', 3, 1, 33, 7],
    ['d-chain', 4, 3, 75, 7],
    ['d-power', 1, 1, 100, 8],
  ]);
});

test('accuracy over time: one point per day, with a running figure for recent answers', () => {
  // No "Z" at the end: these are local times, so each stays on its own calendar day in any time zone.
  const day = (d, results) => results.map((ok) => ({ t: `2026-12-${d}T10:00:00`, topic: 'd-chain', ok }));
  const answers = [...day('01', [true, false]), ...day('03', [true, true, true, false]), ...day('04', [true])];

  const series = accuracySeries(answers, 4);
  assert.deepEqual(series.map((p) => [p.count, p.accuracy, p.recent]), [
    [2, 50, 50],     // day 1: 1 of 2; last 4 answers so far: 1 of 2
    [4, 75, 75],     // day 3: 3 of 4; last 4 answers: T T T F
    [1, 100, 75],    // day 4: 1 of 1; last 4 answers: T T F T
  ]);
  assert.deepEqual(accuracySeries([]), []);
});
