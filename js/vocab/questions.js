// questions.js: builds vocabulary questions. Pure logic, no page code.
//
// Three types, all multiple choice with four options:
//   'definition'  show the word, pick its definition
//   'word'        show a definition, pick the word
//   'gap'         show an example sentence with the word missing, pick the word
//
// The wrong options ("distractors") are chosen so that only one answer can be right:
// same part of speech, same deck where possible, and never a near-synonym of the answer.

export const BLANK = '_____';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

/** A shuffled copy of a list. */
export function shuffle(list, rng = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Small words that say nothing about meaning; ignored when comparing definitions.
const FILLER = new Set(('a an the of to in on or and for with by at as is are be that which who it its one '
  + 'something someone especially often very so not than from into such way manner').split(' '));

const meaningWords = (definition) =>
  new Set(definition.toLowerCase().match(/[a-z]+/g)?.filter((w) => !FILLER.has(w) && w.length > 2) ?? []);

/**
 * Are two words too close in meaning to appear as options in the same question?
 * True if one lists the other as a synonym, if they share a synonym,
 * or if their definitions use mostly the same words.
 */
export function related(a, b) {
  const lower = (list) => list.map((s) => s.toLowerCase());
  const synA = lower(a.synonyms);
  const synB = lower(b.synonyms);
  if (synA.includes(b.word.toLowerCase()) || synB.includes(a.word.toLowerCase())) return true;
  if (synA.some((s) => synB.includes(s))) return true;

  const wordsA = meaningWords(a.definition);
  const wordsB = meaningWords(b.definition);
  const shared = [...wordsA].filter((w) => wordsB.has(w)).length;
  const smaller = Math.min(wordsA.size, wordsB.size);
  return smaller > 0 && shared / smaller >= 0.5;
}

/**
 * Choose wrong options for a word.
 * Prefers the same deck and part of speech; widens the search only if there are too few.
 */
export function pickDistractors(word, words, rng = Math.random, count = 3) {
  const others = words.filter((other) => other.id !== word.id && !related(word, other));
  const pools = [
    others.filter((o) => o.category === word.category && o.pos === word.pos),
    others.filter((o) => o.pos === word.pos),
    others.filter((o) => o.category === word.category),
    others,
  ];

  const chosen = [];
  for (const pool of pools) {
    for (const candidate of shuffle(pool, rng)) {
      if (chosen.length === count) return chosen;
      // The wrong options must also differ from each other, or two could look equally right.
      if (!chosen.some((c) => c.id === candidate.id || related(c, candidate))) chosen.push(candidate);
    }
  }
  return chosen;
}

/** Split 'He {demurred} politely.' into { before: 'He ', marked: 'demurred', after: ' politely.' } */
export function splitExample(example) {
  const match = example.match(/^(.*?)\{([^{}]+)\}(.*)$/s);
  if (!match) return { before: example, marked: '', after: '' };
  return { before: match[1], marked: match[2], after: match[3] };
}

/**
 * The example sentences that can be used for a fill-the-gap question: only those where the
 * word appears exactly as it is shown in the options. A sentence with "blandishments" is
 * left out, because the option "blandishment" would not fit its gap.
 */
export function gapExamples(word) {
  return word.examples.filter(
    (example) => splitExample(example).marked.toLowerCase() === word.word.toLowerCase(),
  );
}

/** Which question types a word supports. The gap type needs a usable example sentence. */
export function typesFor(word) {
  return gapExamples(word).length ? ['definition', 'word', 'gap'] : ['definition', 'word'];
}

/**
 * Build one question.
 * Returns { type, wordId, title, word?, pos?, definition?, sentence?, options: [{ text, correct }] }
 */
export function makeQuestion(word, words, type, rng = Math.random) {
  const distractors = pickDistractors(word, words, rng);
  const optionText = (entry) => (type === 'definition' ? entry.definition : entry.word);
  const options = shuffle([
    { text: optionText(word), correct: true },
    ...distractors.map((entry) => ({ text: optionText(entry), correct: false })),
  ], rng);

  const question = { type, wordId: word.id, options };
  if (type === 'definition') {
    return { ...question, title: 'What does this word mean?', word: word.word, pos: word.pos };
  }
  if (type === 'word') {
    return { ...question, title: 'Which word means this?', definition: word.definition, pos: word.pos };
  }
  const { before, after } = splitExample(pick(rng, gapExamples(word)));
  return { ...question, title: 'Which word fits the gap?', sentence: `${before}${BLANK}${after}` };
}

/** A question of a random type that the word supports. */
export function makeRandomQuestion(word, words, rng = Math.random) {
  return makeQuestion(word, words, pick(rng, typesFor(word)), rng);
}
