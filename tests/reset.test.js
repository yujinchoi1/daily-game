// Tests for "Reset stats": each mode's stats can be cleared without touching
// its settings or the other modes. Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { setBackend, memoryBackend, load } from '../js/store.js';
import { loadMaths, addRound, saveSettings, clearRounds, recordSkipProgress, DEFAULT_SETTINGS } from '../js/maths/scores.js';
import { buildQuestion } from '../js/maths/questions.js';
import { loadVocab, saveVocab, recordIntroduced, recordAnswer, resetProgress } from '../js/vocab/progress.js';
import { loadCalculus, recordAnswer as recordCalculus, clearAnswers, saveSettings as saveCalculusSettings } from '../js/calculus/progress.js';

/** Put some progress into all three modes. */
function fillEverything() {
  setBackend(memoryBackend());

  saveSettings({ ...DEFAULT_SETTINGS, modes: ['mul', 'div'], level: 'hard' });
  addRound(loadMaths().settings, 12);
  addRound(loadMaths().settings, 15);
  recordSkipProgress([buildQuestion('mul', [19, 12])], []);

  const vocab = loadVocab();
  vocab.settings = { categories: ['business'], newPerDay: 20 };
  vocab.custom = [{ id: 'my-petrichor', word: 'petrichor' }];
  recordIntroduced(vocab, 'laconic', false, '2026-12-14');
  recordAnswer(vocab, 'laconic', true, '2026-12-14');
  saveVocab(vocab);

  saveCalculusSettings({ kinds: ['integral'], levels: ['hard'] });
  recordCalculus({ templateId: 't', topic: 'i-parts', kind: 'integral', level: 'hard' }, true);
}

test('resetting maths deletes the rounds and skipped questions and keeps the settings', () => {
  fillEverything();
  clearRounds();
  const maths = loadMaths();
  assert.deepEqual(maths.rounds, []);
  assert.deepEqual(maths.skipped, {}, 'the list of skipped questions is cleared too');
  assert.deepEqual(maths.settings.modes, ['mul', 'div']);
  assert.equal(maths.settings.level, 'hard');
  // The other modes are untouched.
  assert.equal(Object.keys(loadVocab().cards).length, 1);
  assert.equal(loadCalculus().answers.length, 1);
});

test('resetting vocabulary forgets progress but keeps your own words and settings', () => {
  fillEverything();
  const vocab = loadVocab();
  resetProgress(vocab);
  saveVocab(vocab);

  const after = loadVocab();
  assert.deepEqual(after.cards, {});
  assert.deepEqual(after.days, {});
  assert.deepEqual(after.custom, [{ id: 'my-petrichor', word: 'petrichor' }]);
  assert.deepEqual(after.settings, { categories: ['business'], newPerDay: 20 });
  assert.equal(loadMaths().rounds.length, 2);
  assert.equal(loadCalculus().answers.length, 1);
});

test('resetting calculus deletes the answers and keeps the settings', () => {
  fillEverything();
  clearAnswers();
  const calculus = loadCalculus();
  assert.deepEqual(calculus.answers, []);
  assert.deepEqual(calculus.settings, { kinds: ['integral'], levels: ['hard'] });
  assert.equal(loadMaths().rounds.length, 2);
  assert.equal(load('vocab').custom.length, 1);
});
