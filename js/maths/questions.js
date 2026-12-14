// questions.js: makes mental maths questions. Pure logic, no page code,
// so the tests can run it in Node.
//
// A question looks like:
//   { mode: 'add', parts: [47, 38], text: '47 + 38', answer: 85 }
//   { mode: 'fraction', parts: [3, 8], text: '3/8', answer: 0.375,
//     fraction: { top: 3, bottom: 8 }, note: 'as a decimal' }

export const MODES = [
  { id: 'add',      name: 'Addition' },
  { id: 'sub',      name: 'Subtraction' },
  { id: 'mul',      name: 'Multiplication' },
  { id: 'div',      name: 'Division' },
  { id: 'percent',  name: 'Percentages' },
  { id: 'fraction', name: 'Fractions' },
  { id: 'square',   name: 'Squares' },
];

/** The shortcut on the setup screen selects these. */
export const FOUR_OPERATIONS = ['add', 'sub', 'mul', 'div'];

export const LEVELS = [
  { id: 'easy',   name: 'Easy' },
  { id: 'medium', name: 'Medium' },
  { id: 'hard',   name: 'Hard' },
  { id: 'custom', name: 'Custom' },
];

export const modeName = (id) => MODES.find((mode) => mode.id === id)?.name ?? id;
export const levelName = (id) => LEVELS.find((level) => level.id === id)?.name ?? id;

/** Remove unknown or repeated modes and put the rest in the standard order. */
export function cleanModes(modes) {
  const chosen = Array.isArray(modes) ? modes : [];
  return MODES.map((mode) => mode.id).filter((id) => chosen.includes(id));
}

/** "Addition + Subtraction", or a short name for the two common full sets. */
export function modesText(modes) {
  const clean = cleanModes(modes);
  if (clean.length === MODES.length) return 'All modes';
  if (clean.join() === FOUR_OPERATIONS.join()) return 'All four operations';
  return clean.map(modeName).join(' + ');
}

// Number sizes for each difficulty.
//   add:    both numbers in an addition (subtraction is the same sum run backwards)
//   mulA/B: the two numbers in a multiplication (division is the same product run backwards)
//   square: the number being squared
export const PRESETS = {
  easy: {
    add: { min: 2, max: 20 },
    mulA: { min: 2, max: 9 }, mulB: { min: 2, max: 9 },
    square: { min: 2, max: 12 },
  },
  medium: {
    add: { min: 2, max: 100 },
    mulA: { min: 2, max: 12 }, mulB: { min: 2, max: 100 },
    square: { min: 11, max: 30 },
  },
  hard: {
    add: { min: 100, max: 999 },
    mulA: { min: 11, max: 30 }, mulB: { min: 11, max: 99 },
    square: { min: 31, max: 99 },
  },
};

// Percentages: which percentages are asked, and of what. Bases are multiples of 20,
// which keeps every answer to at most one decimal place.
const PERCENTS = {
  easy:   { percents: [10, 20, 25, 50, 75], baseMax: 400 },
  medium: { percents: [5, 15, 30, 35, 40, 45, 60, 65, 70, 80, 85, 90], baseMax: 600 },
  hard:   {
    percents: [2.5, 7.5, 12.5, 17.5, 22.5, 37.5, 62.5, 87.5, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 21, 23, 24],
    baseMax: 1200,
  },
};

// Fractions: the denominators used. Hard includes ones that recur (thirds, sevenths ...),
// which are answered to 3 decimal places.
const DENOMINATORS = {
  easy: [2, 4, 5, 10],
  medium: [4, 5, 8, 20, 25, 50],
  hard: [3, 6, 7, 9, 11, 12, 16, 40],
};

// Which part of the custom settings each mode uses.
// Percentages and fractions have no custom ranges: under Custom they use one of the
// three presets, chosen with "preset".
const USES = {
  add: ['add'], sub: ['add'],
  mul: ['mulA', 'mulB'], div: ['mulA', 'mulB'],
  square: ['square'],
  percent: ['preset'], fraction: ['preset'],
};

/**
 * Tidy up custom settings typed by the user: whole numbers, sensible limits, min <= max.
 * Shape: { add: {min, max}, mulA: {min, max}, mulB: {min, max}, square: {min, max}, preset }
 */
export function cleanRanges(custom = {}) {
  const clean = {};
  for (const key of ['add', 'mulA', 'mulB', 'square']) {
    const fallback = PRESETS.medium[key];
    const lowest = key === 'add' ? 0 : 1;   // dividing by 0 must never happen
    const toInt = (value, otherwise) => {
      const number = Math.round(Number(value));
      return Number.isFinite(number) ? Math.min(Math.max(number, lowest), 9999) : otherwise;
    };
    const min = toInt(custom?.[key]?.min, fallback.min);
    const max = toInt(custom?.[key]?.max, fallback.max);
    clean[key] = { min: Math.min(min, max), max: Math.max(min, max) };
  }
  clean.preset = PRESETS[custom?.preset] ? custom.preset : 'medium';
  return clean;
}

/**
 * The parts of the custom settings that the chosen modes actually use, in a fixed order.
 * Rounds are grouped by this in the stats, so changing a range that the chosen modes
 * do not use does not start a new group. Returns null for Easy, Medium and Hard.
 */
export function relevantRanges(modes, level, custom) {
  if (PRESETS[level]) return null;
  const clean = cleanRanges(custom);
  const keys = new Set(cleanModes(modes).flatMap((mode) => USES[mode]));
  const relevant = {};
  for (const key of ['add', 'mulA', 'mulB', 'square', 'preset']) {
    if (keys.has(key)) relevant[key] = clean[key];
  }
  return relevant;
}

/** Custom ranges in words, e.g. "adding 2–100, multiplying 2–12 × 2–100". */
export function rangesText(ranges) {
  if (!ranges) return 'ranges not recorded';
  const span = (range) => `${range.min}–${range.max}`;
  const parts = [];
  if (ranges.add) parts.push(`adding ${span(ranges.add)}`);
  if (ranges.mulA && ranges.mulB) parts.push(`multiplying ${span(ranges.mulA)} × ${span(ranges.mulB)}`);
  if (ranges.square) parts.push(`squares of ${span(ranges.square)}`);
  if (ranges.preset) parts.push(`${levelName(ranges.preset).toLowerCase()} percentages and fractions`);
  return parts.join(', ');
}

// ---------- helpers ----------

/** A random whole number from min to max, inclusive. rng() returns a number in [0, 1). */
const randInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
/** Round away the tiny errors of computer arithmetic, e.g. 0.1 + 0.2 = 0.30000000000000004. */
const tidy = (value, places = 4) => Number(value.toFixed(places));

/** True if 1/bottom is a decimal that stops (bottom has no prime factors except 2 and 5). */
function terminates(bottom) {
  let n = bottom;
  while (n % 2 === 0) n /= 2;
  while (n % 5 === 0) n /= 5;
  return n === 1;
}

// ---------- building a question from its numbers ----------
// A question is fully described by its mode and its numbers ("parts"):
//   add      [a, b]         a + b
//   sub      [a, b]         (a + b) − a      an addition run backwards, so never negative
//   mul      [a, b]         a × b
//   div      [a, b]         (a × b) ÷ a      a multiplication run backwards, so always whole
//   square   [n]            n²
//   percent  [p, amount]    p% of amount
//   fraction [top, bottom]  top/bottom as a decimal
// Saving just the mode and parts is enough to bring a question back later, which is how
// skipped questions are remembered.

/** Build the question for a mode and its numbers. */
export function buildQuestion(mode, parts) {
  const [a, b] = parts;
  const question = { mode, parts };
  switch (mode) {
    case 'add': return { ...question, text: `${a} + ${b}`, answer: a + b };
    case 'sub': return { ...question, text: `${a + b} − ${a}`, answer: b };
    case 'mul': return { ...question, text: `${a} × ${b}`, answer: a * b };
    case 'div': return { ...question, text: `${a * b} ÷ ${a}`, answer: b };
    case 'square': return { ...question, text: `${a}²`, answer: a * a };
    case 'percent': return { ...question, text: `${a}% of ${b}`, answer: tidy((a * b) / 100) };
    case 'fraction': {
      const exact = terminates(b);
      return {
        ...question,
        text: `${a}/${b}`,
        fraction: { top: a, bottom: b },
        answer: exact ? tidy(a / b, 6) : tidy(a / b, 3),
        note: exact ? 'as a decimal' : 'as a decimal, to 3 d.p.',
      };
    }
    default: throw new Error(`Unknown mode: ${mode}`);
  }
}

/** Is this a mode and a set of numbers that buildQuestion can use? (Guards saved data.) */
export function isValidQuestion(mode, parts) {
  const wanted = { add: 2, sub: 2, mul: 2, div: 2, square: 1, percent: 2, fraction: 2 }[mode];
  return Boolean(wanted) && Array.isArray(parts) && parts.length === wanted
    && parts.every((n) => Number.isFinite(n) && n >= 0)
    && !(mode === 'div' && parts[0] === 0) && !(mode === 'fraction' && parts[1] === 0);
}

/**
 * A name for a question that is the same however it is written:
 * 19 × 12 and 12 × 19 are one question, and so are 7 + 5 and 5 + 7.
 */
export function questionKey(mode, parts) {
  const ordered = mode === 'add' || mode === 'mul' ? [...parts].sort((x, y) => x - y) : parts;
  return `${mode}:${ordered.join(',')}`;
}

// ---------- choosing the numbers at random: one chooser per mode ----------
// Each takes: rng, the number ranges, and the preset used for percentages and fractions.

const choosers = {
  add: (rng, r) => [randInt(rng, r.add.min, r.add.max), randInt(rng, r.add.min, r.add.max)],
  sub: (rng, r) => [randInt(rng, r.add.min, r.add.max), randInt(rng, r.add.min, r.add.max)],

  mul(rng, r) {
    const a = randInt(rng, r.mulA.min, r.mulA.max);
    const b = randInt(rng, r.mulB.min, r.mulB.max);
    return rng() < 0.5 ? [a, b] : [b, a];   // show either order
  },

  div: (rng, r) => [randInt(rng, r.mulA.min, r.mulA.max), randInt(rng, r.mulB.min, r.mulB.max)],
  square: (rng, r) => [randInt(rng, r.square.min, r.square.max)],

  percent(rng, r, preset) {
    const { percents, baseMax } = PERCENTS[preset];
    return [pick(rng, percents), 20 * randInt(rng, 1, baseMax / 20)];
  },

  fraction(rng, r, preset) {
    const bottom = pick(rng, DENOMINATORS[preset]);
    let top;
    do { top = randInt(rng, 1, bottom - 1); } while (gcd(top, bottom) !== 1);   // lowest terms only
    return [top, bottom];
  },
};

/**
 * Make one question of a given mode.
 * settings: { level, custom }
 */
export function makeQuestionOf(mode, settings, rng = Math.random) {
  const { level, custom } = settings;
  const isPreset = Boolean(PRESETS[level]);
  const ranges = isPreset ? PRESETS[level] : cleanRanges(custom);
  const preset = isPreset ? level : ranges.preset;
  return buildQuestion(mode, choosers[mode](rng, ranges, preset));
}

// ---------- practising skipped questions ----------

/**
 * A question close to a given one: the same kind, with nearby numbers.
 * For 19 × 12 this gives the likes of 18 × 13, 19 × 14 or 21 × 12.
 */
export function similarQuestion(mode, parts, rng = Math.random) {
  // Move a number up or down by 1 or 2, never below `least`.
  const nudge = (n, least = 2) => Math.max(least, n + pick(rng, [-2, -1, 1, 2]));

  switch (mode) {
    case 'add': case 'sub': case 'mul': case 'div': {
      const change = pick(rng, ['first', 'second', 'both']);
      return buildQuestion(mode, [
        change === 'second' ? parts[0] : nudge(parts[0]),
        change === 'first' ? parts[1] : nudge(parts[1]),
      ]);
    }
    case 'square':
      return buildQuestion(mode, [nudge(parts[0])]);
    case 'percent': {
      const [percent, amount] = parts;
      // Either the same percentage of a nearby amount (amounts go in steps of 20,
      // which keeps the answers tidy) ...
      if (rng() < 0.5) {
        return buildQuestion(mode, [percent, Math.max(20, amount + 20 * pick(rng, [-2, -1, 1, 2]))]);
      }
      // ... or the next percentage up or down in the same difficulty's list.
      const list = Object.values(PERCENTS).map((p) => p.percents).find((l) => l.includes(percent)) ?? [percent];
      const at = Math.min(list.length - 1, Math.max(0, list.indexOf(percent) + pick(rng, [-1, 1])));
      return buildQuestion(mode, [list[at], amount]);
    }
    case 'fraction': {
      // Another fraction with the same bottom number.
      const bottom = parts[1];
      const tops = [];
      for (let top = 1; top < bottom; top++) if (gcd(top, bottom) === 1 && top !== parts[0]) tops.push(top);
      return buildQuestion(mode, [tops.length ? pick(rng, tops) : parts[0], bottom]);
    }
    default: throw new Error(`Unknown mode: ${mode}`);
  }
}

/**
 * The next question of a "Practise my skips" round.
 * skips: [{ mode, parts, weight }], the questions skipped before; a bigger weight comes up more often.
 * About half the questions are the skipped ones themselves, the rest are similar ones.
 */
export function makePracticeQuestion(skips, rng = Math.random, previousText = null) {
  const total = skips.reduce((sum, item) => sum + item.weight, 0);
  let question;
  for (let attempt = 0; attempt < 10; attempt++) {
    // Choose one skipped question, in proportion to its weight.
    let target = rng() * total;
    const source = skips.find((item) => (target -= item.weight) < 0) ?? skips.at(-1);
    question = rng() < 0.5
      ? buildQuestion(source.mode, source.parts)
      : similarQuestion(source.mode, source.parts, rng);
    if (question.text !== previousText) break;
  }
  return question;
}

/**
 * Make the next question of a round: one of the selected modes, chosen at random.
 * settings: { modes, level, custom }    rng: source of random numbers (swapped in tests)
 * previousText: the last question shown, so the same one is not asked twice in a row.
 */
export function makeQuestion(settings, rng = Math.random, previousText = null) {
  const modes = cleanModes(settings.modes);
  if (!modes.length) modes.push('add');

  let question;
  for (let attempt = 0; attempt < 10; attempt++) {
    question = makeQuestionOf(pick(rng, modes), settings, rng);
    if (question.text !== previousText) break;
  }
  return question;
}

/**
 * Is what has been typed so far the right answer?
 * Compared as numbers, so ".375" and "0.375" both match 0.375.
 */
export function isCorrect(typed, answer) {
  if (!/\d/.test(typed)) return false;   // "" and "." are not answers
  const value = Number(typed);
  return Number.isFinite(value) && Math.abs(value - answer) < 1e-9;
}
