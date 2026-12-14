// Checks the word bank in data/ so a typo in a JSON file is caught before it reaches the app.
// Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { DECKS, PARTS_OF_SPEECH } from '../js/vocab/decks.js';

const decks = DECKS.map((deck) => ({
  ...deck,
  words: JSON.parse(readFileSync(new URL(`../data/${deck.file}`, import.meta.url), 'utf8')),
}));
const all = decks.flatMap((deck) => deck.words);

test('each deck has 200 words and no word appears twice anywhere', () => {
  for (const deck of decks) assert.equal(deck.words.length, 200, deck.file);
  assert.equal(new Set(all.map((w) => w.id)).size, all.length, 'ids must be unique');
  assert.equal(new Set(all.map((w) => w.word.toLowerCase())).size, all.length, 'words must be unique');
});

test('every entry has the right shape', () => {
  for (const deck of decks) {
    for (const w of deck.words) {
      const where = `${deck.file}: ${w.word}`;
      assert.deepEqual(Object.keys(w).sort(),
        ['category', 'definition', 'examples', 'id', 'pos', 'synonyms', 'word'], where);
      assert.equal(w.category, deck.id, where);
      assert.equal(w.id, w.word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), where);
      assert.ok(PARTS_OF_SPEECH.includes(w.pos), `${where}: pos ${w.pos}`);
      assert.ok(w.synonyms.length >= 2 && w.synonyms.length <= 4, `${where}: 2 to 4 synonyms`);
      assert.ok(!w.synonyms.some((s) => s.toLowerCase() === w.word.toLowerCase()), `${where}: synonym equals the word`);
    }
  }
});

test('definitions are short, consistent in form and do not contain the word', () => {
  for (const w of all) {
    const count = w.definition.split(/\s+/).length;
    assert.ok(count >= 3 && count <= 16, `${w.word}: definition has ${count} words`);
    assert.ok(!w.definition.endsWith('.'), `${w.word}: no full stop at the end`);
    assert.ok(/^[a-z]/.test(w.definition), `${w.word}: starts in lower case`);
    if (w.pos === 'verb') assert.ok(w.definition.startsWith('to '), `${w.word}: verb definitions start with "to"`);
    const stem = w.word.toLowerCase().split(/[ -]/)[0].slice(0, 5);
    if (stem.length === 5) assert.ok(!w.definition.toLowerCase().includes(stem), `${w.word}: definition uses the word itself`);
  }
});

test('every word has two example sentences with the word marked once in braces', () => {
  for (const w of all) {
    assert.equal(w.examples.length, 2, w.word);
    for (const example of w.examples) {
      const marks = example.match(/\{[^{}]+\}/g) ?? [];
      assert.equal(marks.length, 1, `${w.word}: ${example}`);
      const marked = marks[0].slice(1, -1).toLowerCase().replace(/[^a-z]/g, '');
      const start = w.word.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
      assert.ok(marked.includes(start), `${w.word}: marked form "${marks[0]}" is a different word`);
      const length = example.replace(/[{}]/g, '').split(/\s+/).length;
      assert.ok(length >= 8 && length <= 24, `${w.word}: example has ${length} words`);
      assert.match(example, /[.?!"']$/, `${w.word}: example should end like a sentence`);
    }
  }
});

test('spelling is British', () => {
  const american = /\b(\w+i[zs]ation(?<!isation)\w*|\w{3,}iz(e|es|ed|ing)\b|colors?|favou?rs?(?<!favours?)|labor\b|honor\b|behavior|centers?\b|defense|analyz\w+|programs?\b|fulfill\b|traveled|canceled|gray\b)/i;
  const fine = new Set(['size', 'sized', 'prize', 'prized', 'seize', 'seized', 'downsize', 'downsized']);
  for (const w of all) {
    const text = [w.definition, ...w.examples, ...w.synonyms].join(' ');
    const hit = text.match(american);
    assert.ok(!hit || fine.has(hit[0].toLowerCase()), `${w.word}: "${hit?.[0]}" looks American`);
  }
});
