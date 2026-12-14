// generator.js: turns a question template into a finished multiple-choice question.
// Pure logic, no page code, so the tests can run it.
//
// A template (see the files in templates/) describes a family of questions, e.g.
// "differentiate tan(ax)". Each time it is used, random numbers are chosen, so the
// questions never run out. The generator then:
//   1. throws away any wrong option that happens to be right for these numbers,
//      or that duplicates another option
//   2. picks three wrong options and shuffles them with the right one
//   3. for integrals, adds "+ C" (and sometimes tests whether you remember it)

import { tex, evaluate } from './expr.js';

export const KINDS = [
  { id: 'derivative', name: 'Derivatives' },
  { id: 'integral', name: 'Integrals' },
];

export const LEVELS = [
  { id: 'easy', name: 'Easy' },
  { id: 'medium', name: 'Medium' },
  { id: 'hard', name: 'Hard' },
];

// Every template belongs to one topic. Accuracy is tracked per topic.
export const TOPICS = [
  { id: 'd-power', kind: 'derivative', name: 'Power rule' },
  { id: 'd-trig', kind: 'derivative', name: 'Basic trig' },
  { id: 'd-exp-ln', kind: 'derivative', name: 'Exponentials and logs' },
  { id: 'd-chain', kind: 'derivative', name: 'Chain rule' },
  { id: 'd-product', kind: 'derivative', name: 'Product rule' },
  { id: 'd-quotient', kind: 'derivative', name: 'Quotient rule' },
  { id: 'd-inverse-trig', kind: 'derivative', name: 'Inverse trig' },
  { id: 'd-combined', kind: 'derivative', name: 'Combined rules' },
  { id: 'i-power', kind: 'integral', name: 'Power rule' },
  { id: 'i-trig', kind: 'integral', name: 'Basic trig' },
  { id: 'i-exp-ln', kind: 'integral', name: 'Exponentials and 1/x' },
  { id: 'i-reverse-chain', kind: 'integral', name: 'Reverse chain rule' },
  { id: 'i-substitution', kind: 'integral', name: 'Substitution' },
  { id: 'i-parts', kind: 'integral', name: 'Integration by parts' },
  { id: 'i-partial-fractions', kind: 'integral', name: 'Partial fractions' },
  { id: 'i-inverse-trig', kind: 'integral', name: 'Inverse trig' },
];

export const topicName = (id) => TOPICS.find((topic) => topic.id === id)?.name ?? id;
export const kindName = (id) => KINDS.find((kind) => kind.id === id)?.name ?? id;

/** How often an integral question also tests the "+ C". */
const C_TRAP_CHANCE = 0.3;
export const MISSING_C = 'The constant of integration, + C, is missing.';

// ---------- random numbers ----------

/**
 * A source of random numbers with a few helpers for templates.
 * Giving the same seed gives the same numbers, which makes test failures repeatable.
 */
export function makeRng(seed = Math.floor(Math.random() * 2 ** 32)) {
  let state = seed >>> 0;
  const next = () => {            // the "mulberry32" generator: small, fast and good enough
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min, max) => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    /** A whole number from min to max inclusive. */
    int,
    /** One item of a list. */
    pick: (list) => list[int(0, list.length - 1)],
    /** A whole number from min to max inclusive, but never 0. */
    nonZero(min, max) {
      let value = 0;
      while (value === 0) value = int(min, max);
      return value;
    },
    /** True with the given probability. */
    chance: (probability = 0.5) => next() < probability,
    /** A shuffled copy of a list. */
    shuffle(list) {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(0, i);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

// ---------- comparing expressions by their numbers ----------

/** Where expressions are compared, unless a template says otherwise. Away from 0 and 1 on purpose. */
export const DEFAULT_DOMAIN = [0.15, 0.85];

/** Six unevenly spaced points inside a range of x values. */
export function samplePoints([low, high] = DEFAULT_DOMAIN) {
  return [0.07, 0.23, 0.41, 0.58, 0.77, 0.94].map((t) => low + t * (high - low));
}

/** The slope of an expression at a point, measured numerically. */
export function slope(expression, at, h = 1e-5) {
  return (evaluate(expression, at + h) - evaluate(expression, at - h)) / (2 * h);
}

const close = (a, b, tolerance) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * Do two functions agree at every sample point?
 * measure: how to turn an expression and a point into a number (its value, or its slope).
 * Points where either is undefined are skipped; at least three usable points are required.
 */
function agree(a, b, points, measure, tolerance) {
  let compared = 0;
  for (const point of points) {
    const va = measure(a, point);
    const vb = measure(b, point);
    if (!Number.isFinite(va) || !Number.isFinite(vb)) continue;
    compared += 1;
    if (!close(va, vb, tolerance)) return false;
  }
  if (compared < 3) throw new Error('Too few points where both expressions are defined');
  return true;
}

/** The same function: equal values everywhere we look. */
export const sameValues = (a, b, points) => agree(a, b, points, evaluate, 1e-7);
/** The same up to a constant: equal slopes everywhere we look. */
export const sameSlopes = (a, b, points) => agree(a, b, points, slope, 1e-5);

// ---------- building a question ----------

function promptFor(template, f) {
  if (template.kind === 'derivative') {
    return { title: 'Differentiate with respect to x', tex: tex(f) };
  }
  // A sum under the integral sign needs brackets: ∫(x² + 1) dx
  const inside = f.type === 'add' ? `\\left(${tex(f)}\\right)` : tex(f);
  return { title: 'Find the integral', tex: `\\int ${inside}\\,dx` };
}

/**
 * Make one question from a template.
 * Returns null if these particular random numbers left fewer than three usable wrong
 * options; the caller simply tries again.
 *
 * The question:
 *   { templateId, kind, level, topic, title, promptTex,
 *     options: [{ tex, correct, mistake, expr, hasC }],   in the order to show them
 *     steps: [text with $maths$ in it], answerTex }
 */
export function generate(template, rng = makeRng()) {
  const built = template.build(rng);
  const points = samplePoints(template.domain);
  const isIntegral = template.kind === 'integral';
  // Two answers to an integral are "the same" if they differ only by a constant.
  const same = isIntegral ? sameSlopes : sameValues;

  // Keep the wrong options that really are wrong, and that differ from each other.
  const usable = [];
  for (const candidate of built.wrong) {
    if (tex(candidate.expr) === tex(built.answer) || same(candidate.expr, built.answer, points)) continue;
    if (usable.some((kept) => tex(kept.expr) === tex(candidate.expr) || same(kept.expr, candidate.expr, points))) continue;
    usable.push(candidate);
  }
  if (usable.length < 3) return null;
  const wrong = rng.shuffle(usable).slice(0, 3);

  const option = (expr, hasC, correct, mistake) => ({
    tex: hasC ? `${tex(expr)} + C` : tex(expr),
    correct,
    mistake,
    expr,
    hasC,
  });

  let options;
  if (!isIntegral) {
    options = [option(built.answer, false, true, null), ...wrong.map((w) => option(w.expr, false, false, w.mistake))];
  } else if (rng.chance(C_TRAP_CHANCE)) {
    // Two answers, each with and without "+ C". The pairs look alike, so spotting
    // the missing constant does not reveal which of the two is right.
    const [other] = wrong;
    options = [
      option(built.answer, true, true, null),
      option(built.answer, false, false, MISSING_C),
      option(other.expr, true, false, other.mistake),
      option(other.expr, false, false, `${other.mistake} ${MISSING_C}`),
    ];
  } else {
    options = [option(built.answer, true, true, null), ...wrong.map((w) => option(w.expr, true, false, w.mistake))];
  }

  const prompt = promptFor(template, built.f);
  return {
    templateId: template.id,
    kind: template.kind,
    level: template.level,
    topic: template.topic,
    title: prompt.title,
    promptTex: prompt.tex,
    f: built.f,
    options: rng.shuffle(options),
    steps: built.steps,
    answerTex: isIntegral ? `${tex(built.answer)} + C` : tex(built.answer),
  };
}

/**
 * A random question of the chosen kinds and levels.
 * templates: the list to choose from (normally ALL_TEMPLATES from templates/index.js)
 */
export function randomQuestion(templates, { kinds, levels }, rng = makeRng()) {
  const pool = templates.filter((t) => kinds.includes(t.kind) && levels.includes(t.level));
  if (!pool.length) return null;
  for (let attempt = 0; attempt < 50; attempt++) {
    const question = generate(rng.pick(pool), rng);
    if (question) return question;
  }
  return null;
}
