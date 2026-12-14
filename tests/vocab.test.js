// Tests for the vocabulary logic: scheduling, questions, progress and your own words.
// Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { GRADE, dayString, addDays, learnCard, knownCard, review, isDue } from '../js/vocab/srs.js';
import {
  BLANK, related, pickDistractors, makeQuestion, makeRandomQuestion, typesFor, splitExample, gapExamples,
} from '../js/vocab/questions.js';
import { markWord, buildCustomWord } from '../js/vocab/decks.js';
import {
  loadVocab, saveVocab, counts, buildQueue, requeue, newAllowance, allowMoreToday, nextDueDay,
  recordIntroduced, recordAnswer, recordReview, removeCustomWord, vocabStats,
} from '../js/vocab/progress.js';
import { setBackend, memoryBackend } from '../js/store.js';

const readDeck = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const WORDS = [...readDeck('vocab-general.json'), ...readDeck('vocab-business.json')];
const byId = (id) => WORDS.find((word) => word.id === id);

function seededRng(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// ---------- srs.js ----------

test('days are plain text and adding days crosses months and years', () => {
  assert.equal(dayString(new Date(2026, 11, 5)), '2026-12-05');
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('a learned card follows the SM-2 gaps: 1 day, 6 days, then times the ease', () => {
  let card = learnCard('2026-01-01');
  assert.ok(isDue(card, '2026-01-01'), 'a new card comes back the same day');

  card = review(card, GRADE.good, '2026-01-01');
  assert.deepEqual([card.reps, card.interval, card.due], [1, 1, '2026-01-02']);
  card = review(card, GRADE.good, '2026-01-02');
  assert.deepEqual([card.reps, card.interval, card.due], [2, 6, '2026-01-08']);
  card = review(card, GRADE.good, '2026-01-08');
  assert.deepEqual([card.reps, card.interval, card.due], [3, 15, '2026-01-23']);   // 6 x 2.5
  assert.equal(card.ease, 2.5, '"good" leaves the ease unchanged');
  assert.ok(!isDue(card, '2026-01-22') && isDue(card, '2026-01-23') && isDue(card, '2026-02-01'));
});

test('easy raises the ease, hard lowers it, and it never drops below 1.3', () => {
  const card = { ...learnCard('2026-01-01'), reps: 2, interval: 6 };
  assert.equal(review(card, GRADE.easy, '2026-01-01').ease, 2.6);
  assert.equal(review(card, GRADE.hard, '2026-01-01').ease, 2.36);
  let weak = { ...card, ease: 1.35 };
  for (let i = 0; i < 5; i++) weak = review(weak, GRADE.hard, '2026-01-01');
  assert.equal(weak.ease, 1.3);
});

test('forgetting a card resets it to today and counts a lapse once', () => {
  const learned = { reps: 4, interval: 40, ease: 2.5, due: '2026-03-01', lapses: 0 };
  const forgotten = review(learned, GRADE.again, '2026-03-01');
  assert.deepEqual(forgotten, { reps: 0, interval: 0, ease: 2.3, due: '2026-03-01', lapses: 1 });
  // Getting it wrong again the same day does not punish it twice.
  assert.deepEqual(review(forgotten, GRADE.again, '2026-03-01'), forgotten);
  // After relearning it starts again from one day.
  assert.equal(review(forgotten, GRADE.good, '2026-03-01').due, '2026-03-02');
  assert.equal(learned.reps, 4, 'review() returns a new card and leaves the old one alone');
});

test('a word that was already known starts with a four-day gap', () => {
  const card = knownCard('2026-01-01');
  assert.deepEqual([card.reps, card.interval, card.due], [1, 4, '2026-01-05']);
  assert.equal(review(card, GRADE.good, '2026-01-05').interval, 6);
});

// ---------- questions.js ----------

test('near-synonyms are recognised as related', () => {
  assert.ok(related(byId('garrulous'), byId('loquacious')), 'share the synonym "talkative"');
  assert.ok(related(byId('avarice'), byId('cupidity')), 'one lists the other');
  assert.ok(related(byId('castigate'), byId('excoriate')), 'definitions use the same words');
  assert.ok(related(byId('liquidation'), byId('winding-up')));
  assert.ok(!related(byId('laconic'), byId('fecund')));
  assert.ok(!related(byId('escrow'), byId('tranche')));
});

test('every word gets three fair wrong options for every question type', () => {
  const rng = seededRng(11);
  for (const word of WORDS) {
    const distractors = pickDistractors(word, WORDS, rng);
    assert.equal(distractors.length, 3, word.word);
    for (const other of distractors) {
      assert.notEqual(other.id, word.id);
      assert.ok(!related(word, other), `${word.word} / ${other.word} are too close`);
      assert.equal(other.category, word.category, `${word.word}: options should come from the same deck`);
    }
    for (const type of typesFor(word)) {
      const q = makeQuestion(word, WORDS, type, rng);
      assert.equal(q.options.length, 4);
      assert.equal(q.options.filter((o) => o.correct).length, 1, `${word.word}/${type}: exactly one right answer`);
      assert.equal(new Set(q.options.map((o) => o.text)).size, 4, `${word.word}/${type}: options must differ`);
      if (type === 'gap') {
        assert.ok(q.sentence.includes(BLANK));
        assert.ok(!q.sentence.includes('{') && !q.sentence.includes('}'));
        assert.ok(!q.sentence.toLowerCase().includes(word.word.toLowerCase()), `${word.word}: the answer shows in the sentence`);
      }
      if (type === 'word') assert.ok(!q.definition.toLowerCase().includes(word.word.toLowerCase()));
    }
  }
});

test('wrong options mostly share the part of speech, so grammar does not give the answer away', () => {
  const rng = seededRng(12);
  let same = 0;
  let total = 0;
  for (const word of WORDS) {
    for (const other of pickDistractors(word, WORDS, rng)) {
      total += 1;
      if (other.pos === word.pos) same += 1;
    }
  }
  assert.ok(same / total > 0.98, `${same} of ${total}`);
});

test('the correct option is not always in the same place', () => {
  const rng = seededRng(13);
  const positions = new Set();
  for (let i = 0; i < 40; i++) {
    positions.add(makeRandomQuestion(byId('laconic'), WORDS, rng).options.findIndex((o) => o.correct));
  }
  assert.equal(positions.size, 4);
});

test('fill-the-gap only uses sentences where the word is in its base form', () => {
  const rng = seededRng(21);
  // "blandishment" appears only as "blandishments" in its examples, so it gets no gap question.
  const plural = byId('blandishment');
  assert.deepEqual(gapExamples(plural), []);
  assert.deepEqual(typesFor(plural), ['definition', 'word']);
  for (let i = 0; i < 30; i++) assert.notEqual(makeRandomQuestion(plural, WORDS, rng).type, 'gap');

  // "demur" has one base-form sentence and one with "demurred": only the first may be used.
  const mixed = { ...byId('laconic'), id: 'demur', word: 'demur', examples: ['He {demurred} politely.', 'Few would {demur} at that.'] };
  assert.deepEqual(gapExamples(mixed), ['Few would {demur} at that.']);
  for (let i = 0; i < 30; i++) {
    assert.equal(makeQuestion(mixed, WORDS, 'gap', rng).sentence, `Few would ${BLANK} at that.`);
  }

  // Across the whole bank: whenever a gap question is made, the answer fits the gap exactly.
  for (const word of WORDS) {
    if (!typesFor(word).includes('gap')) continue;
    for (let i = 0; i < 4; i++) {
      const q = makeQuestion(word, WORDS, 'gap', rng);
      const filled = q.sentence.replace(BLANK, word.word).toLowerCase();
      const originals = word.examples.map((e) => e.replace(/[{}]/g, '').toLowerCase());
      assert.ok(originals.includes(filled), `${word.word}: "${q.sentence}"`);
    }
  }
});

test('splitExample finds the marked word', () => {
  assert.deepEqual(splitExample('He {demurred} politely.'), { before: 'He ', marked: 'demurred', after: ' politely.' });
});

// ---------- decks.js: your own words ----------

test('markWord wraps the word, including other endings', () => {
  assert.equal(markWord('He demurred politely.', 'demur'), 'He {demurred} politely.');
  assert.equal(markWord('They were vilified in the press.', 'vilify'), 'They were {vilified} in the press.');
  assert.equal(markWord('Moral hazard is everywhere.', 'moral hazard'), '{Moral hazard} is everywhere.');
  assert.equal(markWord('Already {marked} here.', 'mark'), 'Already {marked} here.');
  assert.equal(markWord('No such word here.', 'laconic'), null);
  assert.equal(markWord('An unkind remark.', 'kind'), null, 'must be a whole word, not part of another');
});

test('buildCustomWord checks the form and builds an entry', () => {
  const form = {
    word: 'Petrichor', pos: 'noun', definition: 'the smell of rain on dry ground.',
    example1: 'The petrichor after the storm was wonderful.', example2: '', synonyms: 'rain smell, earthy scent',
  };
  const { entry } = buildCustomWord(form);
  assert.deepEqual(entry, {
    id: 'my-petrichor', word: 'Petrichor', pos: 'noun', category: 'custom',
    definition: 'the smell of rain on dry ground',
    examples: ['The {petrichor} after the storm was wonderful.'],
    synonyms: ['rain smell', 'earthy scent'],
  });
  assert.deepEqual(typesFor(entry), ['definition', 'word', 'gap']);
  assert.deepEqual(typesFor({ ...entry, examples: [] }), ['definition', 'word'], 'no example, no gap question');

  assert.match(buildCustomWord({ ...form, word: ' ' }).error, /Type the word/);
  assert.match(buildCustomWord({ ...form, definition: '' }).error, /definition/);
  assert.match(buildCustomWord({ ...form, pos: '' }).error, /part of speech/);
  assert.match(buildCustomWord({ ...form, example1: 'It rained.' }).error, /does not contain/);
  assert.match(buildCustomWord(form, ['my-petrichor']).error, /already/);
  assert.match(buildCustomWord({ ...form, word: 'laconic', example1: '' }, ['laconic']).error, /already/);
});

// ---------- progress.js ----------

test('a study session: new words are limited per day and failed words come back', () => {
  setBackend(memoryBackend());
  const today = '2026-12-14';
  const state = loadVocab();
  state.settings = { categories: ['general'], newPerDay: 5 };

  assert.deepEqual(counts(state, WORDS, today), { due: 0, newToday: 5, unseen: 200, learned: 0, total: 200 });
  let queue = buildQueue(state, WORDS, today, seededRng(1));
  assert.equal(queue.length, 5);
  assert.ok(queue.every((item) => item.kind === 'new' && byId(item.id).category === 'general'));

  // Three were not known (learn card), two were already known.
  queue.slice(0, 3).forEach((item) => recordIntroduced(state, item.id, false, today));
  queue.slice(3).forEach((item) => recordIntroduced(state, item.id, true, today));
  assert.equal(newAllowance(state, today), 0, 'the daily number of new words is used up');
  assert.deepEqual(counts(state, WORDS, today), { due: 3, newToday: 0, unseen: 195, learned: 5, total: 200 });

  // The three learned words are due today; the known ones wait four days.
  queue = buildQueue(state, WORDS, today, seededRng(2));
  assert.deepEqual(queue.map((item) => item.kind), ['review', 'review', 'review']);

  const [first, second, third] = queue.map((item) => item.id);
  recordAnswer(state, first, true, today);  recordReview(state, first, GRADE.good, today);
  recordAnswer(state, second, false, today); recordReview(state, second, GRADE.again, today);
  recordAnswer(state, third, true, today);  recordReview(state, third, GRADE.easy, today);
  assert.equal(state.cards[first].due, '2026-12-15');
  assert.equal(state.cards[second].due, today, 'a wrong answer stays due today');
  assert.deepEqual(state.days[today], { answers: 3, correct: 2, added: 5, extra: 0 });
  assert.equal(nextDueDay(state, WORDS), today);

  // Asking for more new words today raises the allowance.
  allowMoreToday(state, today, 5);
  assert.equal(counts(state, WORDS, today).newToday, 5);

  // Tomorrow: a fresh allowance, and yesterday's words are due.
  const tomorrow = '2026-12-15';
  assert.equal(newAllowance(state, tomorrow), 5);
  assert.equal(counts(state, WORDS, tomorrow).due, 3);

  // Everything survives saving and loading.
  saveVocab(state);
  assert.deepEqual(loadVocab(), state);
});

test('reviews and new words are mixed in the queue, and requeue puts an item a few places later', () => {
  const today = '2026-12-14';
  const state = { cards: {}, custom: [], settings: { categories: ['business'], newPerDay: 3 }, days: {} };
  const business = WORDS.filter((w) => w.category === 'business');
  business.slice(0, 9).forEach((w) => { state.cards[w.id] = { ...learnCard(today), seen: 0, correct: 0, added: today }; });

  const queue = buildQueue(state, WORDS, today, seededRng(3));
  assert.deepEqual(queue.map((item) => item.kind[0]).join(''), 'rrrrnrrrrnrn');

  const item = queue.shift();
  requeue(queue, item);
  assert.equal(queue.indexOf(item), 4);
  const short = [1, 2];
  requeue(short, 99);
  assert.deepEqual(short, [1, 2, 99], 'a short queue puts it at the end');
});

test('stats: learned, due, accuracy, categories and hardest words', () => {
  const today = '2026-12-14';
  const state = { cards: {}, custom: [], settings: { categories: ['general', 'business'], newPerDay: 10 }, days: {} };
  state.cards.laconic = { reps: 5, interval: 30, ease: 2.5, due: '2026-12-20', lapses: 0, seen: 6, correct: 6, added: '2026-11-01' };
  state.cards.fecund = { reps: 0, interval: 0, ease: 2.1, due: today, lapses: 2, seen: 7, correct: 4, added: '2026-11-01' };
  state.cards.escrow = { reps: 1, interval: 1, ease: 2.5, due: '2026-12-13', lapses: 1, seen: 3, correct: 2, added: '2026-12-12' };
  state.days = {
    '2026-11-01': { answers: 10, correct: 5, added: 2, extra: 0 },
    '2026-12-12': { answers: 4, correct: 3, added: 1, extra: 0 },
    '2026-12-13': { answers: 0, correct: 0, added: 0, extra: 5 },
    '2026-12-14': { answers: 6, correct: 6, added: 0, extra: 0 },
  };

  const stats = vocabStats(state, WORDS, today);
  assert.equal(stats.learned, 3);
  assert.equal(stats.mature, 1);
  assert.equal(stats.due, 2);
  assert.equal(stats.total, 400);
  assert.equal(stats.accuracy, 70);            // 14 of 20
  assert.equal(stats.addedThisWeek, 1);
  assert.deepEqual(stats.daily.map((d) => [d.day, d.accuracy]),
    [['2026-11-01', 50], ['2026-12-12', 75], ['2026-12-14', 100]], 'days with no answers are left out');
  assert.deepEqual(stats.categories, [
    { category: 'general', total: 200, learned: 2, mature: 1, due: 1 },
    { category: 'business', total: 200, learned: 1, mature: 0, due: 1 },
  ]);
  assert.deepEqual(stats.hardest.map((h) => h.word), ['fecund', 'escrow']);

  const empty = vocabStats({ cards: {}, custom: [], settings: state.settings, days: {} }, WORDS, today);
  assert.equal(empty.accuracy, null);
  assert.equal(empty.learned, 0);
});

test('removing one of your own words also removes its progress', () => {
  const state = { cards: { 'my-petrichor': learnCard('2026-12-14'), laconic: learnCard('2026-12-14') }, custom: [{ id: 'my-petrichor' }], settings: {}, days: {} };
  removeCustomWord(state, 'my-petrichor');
  assert.deepEqual(state.custom, []);
  assert.deepEqual(Object.keys(state.cards), ['laconic']);
});
