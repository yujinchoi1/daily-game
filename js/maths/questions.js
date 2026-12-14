// questions.js: makes mental maths questions. Pure logic, no page code,
// so the tests can run it in Node.
//
// A question looks like:
//   { text: '47 + 38', answer: 85 }
//   { text: '3/8', answer: 0.375, fraction: { top: 3, bottom: 8 }, note: 'as a decimal' }

export const MODES = [
  { id: 'add',      name: 'Addition' },
  { id: 'sub',      name: 'Subtraction' },
  { id: 'mul',      name: 'Multiplication' },
  { id: 'div',      name: 'Division' },
  { id: 'mixed',    name: 'Mixed' },
  { id: 'percent',  name: 'Percentages' },
  { id: 'fraction', name: 'Fractions' },
  { id: 'square',   name: 'Squares' },
];

export const LEVELS = [
  { id: 'easy',   name: 'Easy' },
  { id: 'medium', name: 'Medium' },
  { id: 'hard',   name: 'Hard' },
  { id: 'custom', name: 'Custom' },
];

export const modeName = (id) => MODES.find((mode) => mode.id === id)?.name ?? id;
export const levelName = (id) => LEVELS.find((level) => level.id === id)?.name ?? id;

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

/** Percentages and fractions only come in the three presets. */
export const supportsCustom = (mode) => mode !== 'percent' && mode !== 'fraction';

/** Tidy up custom ranges typed by the user: whole numbers, sensible limits, min <= max. */
export function cleanRanges(custom = {}) {
  const clean = {};
  for (const key of ['add', 'mulA', 'mulB', 'square']) {
    const fallback = PRESETS.medium[key];
    const lowest = key === 'add' ? 0 : 1;   // dividing by 0 must never happen
    const toInt = (value, otherwise) => {
      const number = Math.round(Number(value));
      return Number.isFinite(number) ? Math.min(Math.max(number, lowest), 9999) : otherwise;
    };
    const min = toInt(custom[key]?.min, fallback.min);
    const max = toInt(custom[key]?.max, fallback.max);
    clean[key] = { min: Math.min(min, max), max: Math.max(min, max) };
  }
  return clean;
}

/** The number ranges in force for a difficulty. */
export function rangesFor(level, custom) {
  return PRESETS[level] ?? cleanRanges(custom);
}

/** A short description of a difficulty, shown on the setup screen. */
export function describeLevel(mode, level, custom) {
  const presetLevel = PRESETS[level] ? level : 'medium';
  if (mode === 'percent') {
    const { percents, baseMax } = PERCENTS[presetLevel];
    const sample = percents.slice(0, 4).map((p) => `${p}%`).join(', ');
    return `${sample} and similar, of numbers up to ${baseMax}`;
  }
  if (mode === 'fraction') {
    const text = `Denominators ${DENOMINATORS[presetLevel].join(', ')}`;
    return presetLevel === 'hard' ? `${text}; recurring answers to 3 decimal places` : text;
  }
  const r = rangesFor(level, custom);
  const span = (range) => `${range.min} to ${range.max}`;
  const addText = `numbers ${span(r.add)}`;
  const mulText = `${span(r.mulA)} times ${span(r.mulB)}`;
  if (mode === 'add' || mode === 'sub') return `Both ${addText}`;
  if (mode === 'mul' || mode === 'div') return `Tables: ${mulText}`;
  if (mode === 'square') return `Squares of ${span(r.square)}`;
  return `Adding: ${addText}. Multiplying: ${mulText}`;   // mixed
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

// ---------- one maker per kind of question ----------

const makers = {
  add(rng, r) {
    const a = randInt(rng, r.add.min, r.add.max);
    const b = randInt(rng, r.add.min, r.add.max);
    return { text: `${a} + ${b}`, answer: a + b };
  },

  // An addition run backwards, so the answer is never negative.
  sub(rng, r) {
    const a = randInt(rng, r.add.min, r.add.max);
    const b = randInt(rng, r.add.min, r.add.max);
    return { text: `${a + b} − ${a}`, answer: b };
  },

  mul(rng, r) {
    const a = randInt(rng, r.mulA.min, r.mulA.max);
    const b = randInt(rng, r.mulB.min, r.mulB.max);
    const [first, second] = rng() < 0.5 ? [a, b] : [b, a];   // show either order
    return { text: `${first} × ${second}`, answer: a * b };
  },

  // A multiplication run backwards, so the answer is always a whole number.
  div(rng, r) {
    const a = randInt(rng, r.mulA.min, r.mulA.max);
    const b = randInt(rng, r.mulB.min, r.mulB.max);
    return { text: `${a * b} ÷ ${a}`, answer: b };
  },

  mixed(rng, r) {
    return makers[pick(rng, ['add', 'sub', 'mul', 'div'])](rng, r);
  },

  square(rng, r) {
    const n = randInt(rng, r.square.min, r.square.max);
    return { text: `${n}²`, answer: n * n };
  },

  percent(rng, r, level) {
    const { percents, baseMax } = PERCENTS[level];
    const percent = pick(rng, percents);
    const base = 20 * randInt(rng, 1, baseMax / 20);
    return { text: `${percent}% of ${base}`, answer: tidy((percent * base) / 100) };
  },

  fraction(rng, r, level) {
    const bottom = pick(rng, DENOMINATORS[level]);
    let top;
    do { top = randInt(rng, 1, bottom - 1); } while (gcd(top, bottom) !== 1);   // lowest terms only
    const exact = terminates(bottom);
    return {
      text: `${top}/${bottom}`,
      fraction: { top, bottom },
      answer: exact ? tidy(top / bottom, 6) : tidy(top / bottom, 3),
      note: exact ? 'as a decimal' : 'as a decimal, to 3 d.p.',
    };
  },
};

/**
 * Make one question.
 * settings: { mode, level, custom }    rng: source of random numbers (swapped in tests)
 * previousText: the last question shown, so the same one is not asked twice in a row.
 */
export function makeQuestion(settings, rng = Math.random, previousText = null) {
  const { mode, level, custom } = settings;
  const maker = makers[mode] ?? makers.add;
  // Percentages and fractions have no custom version; fall back to medium.
  const presetLevel = PRESETS[level] ? level : 'medium';
  const ranges = rangesFor(level, custom);

  let question;
  for (let attempt = 0; attempt < 10; attempt++) {
    question = maker(rng, ranges, presetLevel);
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
