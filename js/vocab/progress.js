// progress.js: your saved vocabulary progress, and the numbers worked out from it.
// No page code, so the tests can run it.
//
// What is saved under "vocab":
//   {
//     cards:    { 'laconic': { reps, interval, ease, due, lapses, seen, correct, added } },
//     custom:   [ word entries you added yourself ],
//     settings: { categories: ['general', 'business'], newPerDay: 10 },
//     days:     { '2026-12-14': { answers, correct, added, extra } }
//   }
// A word has a card once it has been introduced. Words without a card are "new".
// "days" is a small diary: questions answered, how many were right, and words introduced.

import { load, save } from '../store.js';
import { review, learnCard, knownCard, isDue, addDays, GRADE } from './srs.js';
import { shuffle } from './questions.js';

export const DEFAULT_SETTINGS = { categories: ['general', 'business'], newPerDay: 10 };
export const NEW_PER_DAY_CHOICES = [5, 10, 15, 20];

/** A card counts as "mature" once its gap reaches three weeks. */
export const MATURE_DAYS = 21;

export function loadVocab() {
  const saved = load('vocab', {}) ?? {};
  return {
    cards: saved.cards ?? {},
    custom: Array.isArray(saved.custom) ? saved.custom : [],
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    days: saved.days ?? {},
  };
}

export const saveVocab = (state) => save('vocab', state);

/** Today's diary entry, created if needed. */
function diary(state, today) {
  state.days[today] ??= { answers: 0, correct: 0, added: 0, extra: 0 };
  return state.days[today];
}

/** The words in the categories currently switched on. */
export const selectedWords = (state, words) =>
  words.filter((word) => state.settings.categories.includes(word.category));

/** How many more new words may be introduced today. */
export function newAllowance(state, today) {
  const day = state.days[today] ?? { added: 0, extra: 0 };
  return Math.max(0, state.settings.newPerDay + (day.extra ?? 0) - day.added);
}

/** Allow some more new words today, beyond the daily number. */
export function allowMoreToday(state, today, count) {
  diary(state, today).extra += count;
}

/**
 * The numbers shown on the vocabulary start screen, for the selected categories.
 *   due:      introduced words whose review day has arrived
 *   newToday: new words that will be introduced in the next session
 *   unseen:   words never introduced
 *   learned:  words introduced so far
 */
export function counts(state, words, today) {
  const selected = selectedWords(state, words);
  const introduced = selected.filter((word) => state.cards[word.id]);
  const unseen = selected.length - introduced.length;
  return {
    due: introduced.filter((word) => isDue(state.cards[word.id], today)).length,
    newToday: Math.min(unseen, newAllowance(state, today)),
    unseen,
    learned: introduced.length,
    total: selected.length,
  };
}

/** The earliest day on which a selected word is next due, or null. */
export function nextDueDay(state, words) {
  const days = selectedWords(state, words)
    .map((word) => state.cards[word.id]?.due)
    .filter(Boolean)
    .sort();
  return days[0] ?? null;
}

/**
 * The list of things to do in one study session:
 *   [{ kind: 'review', id }, { kind: 'new', id }, ...]
 * Due reviews come in random order, with a new word slipped in after every few.
 */
export function buildQueue(state, words, today, rng = Math.random) {
  const selected = selectedWords(state, words);
  const reviews = shuffle(selected.filter((w) => state.cards[w.id] && isDue(state.cards[w.id], today)), rng)
    .map((word) => ({ kind: 'review', id: word.id }));
  const fresh = shuffle(selected.filter((w) => !state.cards[w.id]), rng)
    .slice(0, newAllowance(state, today))
    .map((word) => ({ kind: 'new', id: word.id }));

  const queue = [];
  const EVERY = 4;   // one new word after every four reviews
  while (reviews.length || fresh.length) {
    queue.push(...reviews.splice(0, EVERY));
    if (fresh.length) queue.push(fresh.shift());
  }
  return queue;
}

/** Put an item back into the queue a few places later, so it is seen again this session. */
export function requeue(queue, item, gap = 4) {
  queue.splice(Math.min(gap, queue.length), 0, item);
}

// ---------- recording what happened ----------

/**
 * A new word has been introduced.
 * known: true if the learner already knew it (and passed the check), so it starts on a longer gap.
 */
export function recordIntroduced(state, id, known, today) {
  const card = known ? knownCard(today) : learnCard(today);
  state.cards[id] = { ...card, seen: 0, correct: 0, added: today };
  diary(state, today).added += 1;
}

/** Count one answered question in the diary (and on the card, if the word has one). */
export function recordAnswer(state, id, correct, today) {
  const day = diary(state, today);
  day.answers += 1;
  if (correct) day.correct += 1;
  const card = state.cards[id];
  if (card) {
    card.seen += 1;
    if (correct) card.correct += 1;
  }
}

/** Reschedule a card after a review. quality is one of GRADE (again, hard, good, easy). */
export function recordReview(state, id, quality, today) {
  state.cards[id] = review(state.cards[id], quality, today);
}

/** Forget all learning progress and history. Your own words and your settings are kept. */
export function resetProgress(state) {
  state.cards = {};
  state.days = {};
}

/** Remove one of your own words, together with its progress. */
export function removeCustomWord(state, id) {
  state.custom = state.custom.filter((word) => word.id !== id);
  delete state.cards[id];
}

// ---------- stats ----------

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);

/**
 * Everything the stats screen shows.
 * words: every word (bank plus your own), not just the selected categories.
 */
export function vocabStats(state, words, today) {
  const cards = words.filter((word) => state.cards[word.id]).map((word) => ({ word, card: state.cards[word.id] }));
  const dayList = Object.keys(state.days).sort().map((day) => ({ day, ...state.days[day] }));
  const studied = dayList.filter((d) => d.answers > 0);
  const sum = (list, key) => list.reduce((total, item) => total + (item[key] ?? 0), 0);
  const lastWeek = studied.slice(-7);

  // One row per category: how far through it you are.
  const categories = [...new Set(words.map((word) => word.category))].map((category) => {
    const inCategory = words.filter((word) => word.category === category);
    const introduced = inCategory.filter((word) => state.cards[word.id]);
    return {
      category,
      total: inCategory.length,
      learned: introduced.length,
      mature: introduced.filter((word) => state.cards[word.id].interval >= MATURE_DAYS).length,
      due: introduced.filter((word) => isDue(state.cards[word.id], today)).length,
    };
  });

  return {
    learned: cards.length,
    mature: cards.filter(({ card }) => card.interval >= MATURE_DAYS).length,
    total: words.length,
    due: cards.filter(({ card }) => isDue(card, today)).length,
    addedThisWeek: sum(dayList.filter((d) => d.day > addDays(today, -7)), 'added'),
    accuracy: percent(sum(studied, 'correct'), sum(studied, 'answers')),
    accuracyLastWeek: percent(sum(lastWeek, 'correct'), sum(lastWeek, 'answers')),
    answers: sum(studied, 'answers'),
    categories,
    // Accuracy for each day studied, for the chart.
    daily: studied.map((d) => ({ day: d.day, answers: d.answers, accuracy: percent(d.correct, d.answers) })),
    // Words forgotten most often, hardest first.
    hardest: cards
      .filter(({ card }) => card.lapses > 0)
      .sort((a, b) => b.card.lapses - a.card.lapses || a.card.ease - b.card.ease)
      .slice(0, 8)
      .map(({ word, card }) => ({ word: word.word, lapses: card.lapses, seen: card.seen, correct: card.correct })),
  };
}

export { GRADE };
