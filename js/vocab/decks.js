// decks.js: where the words come from.
//
// A deck is a JSON file in the data folder: a list of entries like
//   { id, word, pos, category, definition, examples: [..], synonyms: [..] }
// In each example the word is wrapped in braces, e.g. "She gave a {laconic} reply.",
// which is how the app knows where to put the gap, even for forms like {demurred}.
//
// To add a deck: put its JSON file in data/ and add one line to DECKS.

import { fetchJson } from '../ui/fetch-json.js';

export const DECKS = [
  { id: 'general', name: 'General English', file: 'vocab-general.json' },
  { id: 'business', name: 'Business and finance', file: 'vocab-business.json' },
];

/** Words you add yourself live in saved progress, not in a file. */
export const CUSTOM_DECK = { id: 'custom', name: 'My words' };

export const PARTS_OF_SPEECH = ['noun', 'verb', 'adjective', 'adverb'];

export const deckName = (id) => [...DECKS, CUSTOM_DECK].find((deck) => deck.id === id)?.name ?? id;

let bank = null;   // loaded once, then reused

/** Download every deck file (once) and return all their words in one list. */
export async function loadBank() {
  if (bank) return bank;
  // The address is worked out from this file's own location, so it is right wherever the app is hosted.
  // fetchJson gives up after a few seconds, so a dropped connection shows an error instead of waiting for ever.
  const lists = await Promise.all(DECKS.map((deck) =>
    fetchJson(new URL(`../../data/${deck.file}`, import.meta.url))));
  bank = lists.flat();
  return bank;
}

// ---------- your own words ----------

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Wrap the word in braces inside an example sentence.
 *   markWord('He demurred politely.', 'demur') -> 'He {demurred} politely.'
 * Endings are allowed (demurred, covenants). Returns null if the word is not in the sentence.
 */
export function markWord(example, word) {
  if (/\{[^{}]+\}/.test(example)) return example;   // already marked by hand
  // Allow for a dropped final "e" or a "y" that became "i": castigate -> castigating, vilify -> vilified.
  const stem = word.length > 4 ? word.replace(/[ey]$/i, '') : word;
  const pattern = new RegExp(`(^|[^\\p{L}])(${escapeRegExp(stem)}\\p{L}*)`, 'iu');
  const match = example.match(pattern);
  if (!match) return null;
  const start = match.index + match[1].length;
  return `${example.slice(0, start)}{${match[2]}}${example.slice(start + match[2].length)}`;
}

/**
 * Turn what was typed into the "add a word" form into a word entry.
 * form: { word, pos, definition, example1, example2, synonyms } (all text)
 * takenIds: ids already in use, so the same word is not added twice
 * Returns { entry } on success or { error } with a message for the user.
 */
export function buildCustomWord(form, takenIds = []) {
  const word = form.word?.trim();
  const definition = form.definition?.trim().replace(/\.$/, '');
  if (!word) return { error: 'Type the word.' };
  if (!definition) return { error: 'Type a definition.' };
  if (!PARTS_OF_SPEECH.includes(form.pos)) return { error: 'Choose a part of speech.' };

  const id = `my-${word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  if (id === 'my-') return { error: 'The word needs at least one letter or number.' };
  if (takenIds.includes(id) || takenIds.includes(id.slice(3))) {
    return { error: `"${word}" is already in the app.` };
  }

  const examples = [];
  for (const text of [form.example1, form.example2]) {
    const sentence = text?.trim();
    if (!sentence) continue;
    const marked = markWord(sentence, word);
    if (!marked) return { error: `The example "${sentence}" does not contain "${word}".` };
    examples.push(marked);
  }

  const synonyms = (form.synonyms ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return { entry: { id, word, pos: form.pos, category: CUSTOM_DECK.id, definition, examples, synonyms } };
}
