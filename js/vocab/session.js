// session.js: one vocabulary study session.
//
// It works through a queue of items:
//   review: ask a question about a word that is due
//   new:    show a new word and ask "Do you know it?"
//           yes -> check with a definition question; no (or a wrong answer) -> learn card
// Words that were just learned, or answered wrongly, come back a few items later.

import { el } from '../ui/dom.js';
import { loadBank } from './decks.js';
import { dayString } from './srs.js';
import { makeQuestion, makeRandomQuestion, splitExample } from './questions.js';
import {
  loadVocab, saveVocab, buildQueue, requeue, recordIntroduced, recordAnswer, recordReview, GRADE,
} from './progress.js';

/** An example sentence with the studied word in bold. */
function exampleNode(example) {
  const { before, marked, after } = splitExample(example);
  return el('p', { class: 'word-example' }, before, el('strong', {}, marked), after);
}

/** Everything about a word: used as the learn card and after each answer. */
function wordCard(word) {
  return el('div', { class: 'word-card' },
    el('p', { class: 'word-head' },
      el('span', { class: 'word-name' }, word.word),
      el('span', { class: 'word-pos' }, word.pos),
    ),
    el('p', { class: 'word-definition' }, word.definition),
    word.examples.map(exampleNode),
    word.synonyms.length
      ? el('p', { class: 'muted small' }, `Similar: ${word.synonyms.join(', ')}`)
      : null,
  );
}

export function vocabSessionScreen({ outlet }) {
  const today = dayString();
  const progressText = el('span', { class: 'muted num' });
  const stage = el('main', { class: 'content study' }, el('p', { class: 'muted' }, 'Loading words…'));

  outlet.append(
    el('div', { class: 'page' },
      el('header', { class: 'topbar' },
        el('a', { class: 'topbar-link topbar-start', href: '#/vocab' }, '‹ End'),
        el('h1', {}, 'Study'),
        el('span', { class: 'topbar-end' }, progressText),
      ),
      stage,
    ),
  );

  let alive = true;
  let onKey = null;        // the keyboard handler for whatever is on screen now
  const keyListener = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    onKey?.(event);
  };
  window.addEventListener('keydown', keyListener);

  loadBank().then((bank) => {
    if (!alive) return;
    const state = loadVocab();
    const words = [...bank, ...state.custom];
    const byId = new Map(words.map((word) => [word.id, word]));
    const queue = buildQueue(state, words, today).filter((item) => byId.has(item.id));
    const tally = { answers: 0, correct: 0, introduced: 0 };

    /** Show some content, and set what the keyboard does while it is on screen. */
    function show(nodes, keys = null) {
      onKey = keys;
      stage.replaceChildren(...nodes);
      window.scrollTo(0, 0);
    }

    function next() {
      progressText.textContent = queue.length ? `${queue.length} left` : '';
      const item = queue.shift();
      if (!item) return showSummary();
      const word = byId.get(item.id);
      return item.kind === 'new' ? showNewWord(word) : showQuestion(word, makeRandomQuestion(word, words), false);
    }

    // ----- a new word: "Do you know it?" -----
    function showNewWord(word) {
      const know = () => showQuestion(word, makeQuestion(word, words, 'definition'), true);
      const learn = () => showLearnCard(word);
      show([
        el('p', { class: 'study-title' }, 'New word'),
        el('div', { class: 'prompt' },
          el('p', { class: 'prompt-word' }, word.word),
          el('p', { class: 'word-pos' }, word.pos),
        ),
        el('p', { class: 'center' }, 'Do you know this word?'),
        el('div', { class: 'btn-row btn-row-even' },
          el('button', { class: 'btn', type: 'button', onclick: learn }, 'No, show me'),
          el('button', { class: 'btn btn-primary', type: 'button', onclick: know }, 'Yes, test me'),
        ),
      ], (event) => {
        if (event.key === '1' || event.key.toLowerCase() === 'n') learn();
        if (event.key === '2' || event.key.toLowerCase() === 'y') know();
      });
    }

    // ----- the learn card -----
    function showLearnCard(word, failedCheck = false) {
      const done = () => {
        recordIntroduced(state, word.id, false, today);
        tally.introduced += 1;
        saveVocab(state);
        requeue(queue, { kind: 'review', id: word.id });   // test it later in this session
        next();
      };
      show([
        el('p', { class: 'study-title' }, failedCheck ? 'Not quite. Here is the word' : 'Learn this word'),
        wordCard(word),
        el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: done }, 'Got it'),
      ], (event) => { if (event.key === 'Enter') done(); });
    }

    // ----- a question -----
    // isCheck: this is the "Yes, test me" check for a new word, not a scheduled review.
    function showQuestion(word, question, isCheck) {
      const buttons = question.options.map((option, i) => el('button', {
        class: 'option', type: 'button', onclick: () => answer(i),
      }, option.text));

      let prompt;
      if (question.type === 'definition') {
        prompt = el('div', { class: 'prompt' },
          el('p', { class: 'prompt-word' }, question.word),
          el('p', { class: 'word-pos' }, question.pos));
      } else if (question.type === 'word') {
        prompt = el('div', { class: 'prompt' },
          el('p', { class: 'prompt-text' }, question.definition),
          el('p', { class: 'word-pos' }, question.pos));
      } else {
        prompt = el('div', { class: 'prompt' }, el('p', { class: 'prompt-text' }, question.sentence));
      }

      const after = el('div', { class: 'stack' });   // filled in once an option is chosen

      function answer(index) {
        const chosen = question.options[index];
        buttons.forEach((button, i) => {
          button.disabled = true;
          if (question.options[i].correct) button.classList.add('option-right');
          else if (i === index) button.classList.add('option-wrong');
        });
        tally.answers += 1;
        if (chosen.correct) tally.correct += 1;

        if (isCheck) {
          if (chosen.correct) {
            // Already known: start it on a longer gap.
            recordIntroduced(state, word.id, true, today);
            recordAnswer(state, word.id, true, today);
            tally.introduced += 1;
            saveVocab(state);
            finish([
              el('p', { class: 'notice notice-good' }, 'Correct. You will see this word again in 4 days.'),
              wordCard(word),
              el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: next }, 'Continue'),
            ], (event) => { if (event.key === 'Enter') next(); });
          } else {
            recordAnswer(state, word.id, false, today);
            saveVocab(state);
            const learn = () => showLearnCard(word, true);
            finish([
              el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: learn }, 'Show me the word'),
            ], (event) => { if (event.key === 'Enter') learn(); });
          }
          return;
        }

        recordAnswer(state, word.id, chosen.correct, today);
        if (!chosen.correct) {
          recordReview(state, word.id, GRADE.again, today);
          saveVocab(state);
          requeue(queue, { kind: 'review', id: word.id });   // try again later in this session
          finish([
            el('p', { class: 'notice notice-bad' }, 'Not quite. This word will come back shortly.'),
            wordCard(word),
            el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: next }, 'Continue'),
          ], (event) => { if (event.key === 'Enter') next(); });
          return;
        }

        // Correct: the learner says how it felt, which sets how soon the word returns.
        const grade = (quality) => () => {
          recordReview(state, word.id, quality, today);
          saveVocab(state);
          next();
        };
        saveVocab(state);
        // The buttons come before the word card so they are in reach without scrolling.
        finish([
          el('p', { class: 'center muted small' }, 'Correct. How well did you know it?'),
          el('div', { class: 'btn-row btn-row-even' },
            el('button', { class: 'btn', type: 'button', onclick: grade(GRADE.hard) }, 'Hard'),
            el('button', { class: 'btn btn-primary', type: 'button', onclick: grade(GRADE.good) }, 'Good'),
            el('button', { class: 'btn', type: 'button', onclick: grade(GRADE.easy) }, 'Easy'),
          ),
          wordCard(word),
        ], (event) => {
          if (event.key === '1') grade(GRADE.hard)();
          if (event.key === '2' || event.key === 'Enter') grade(GRADE.good)();
          if (event.key === '3') grade(GRADE.easy)();
        });
      }

      /** Put the feedback under the options and move the keyboard on to it. */
      function finish(nodes, keys) {
        after.replaceChildren(...nodes);
        onKey = keys;
        after.firstElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }

      show([
        el('p', { class: 'study-title' }, question.title),
        prompt,
        el('div', { class: 'options' }, buttons),
        after,
      ], (event) => {
        const index = Number(event.key) - 1;   // keys 1 to 4 choose an option
        if (index >= 0 && index < buttons.length) answer(index);
      });
    }

    // ----- the end -----
    function showSummary() {
      const accuracy = tally.answers ? Math.round((tally.correct / tally.answers) * 100) : null;
      show([
        el('div', { class: 'card center' },
          el('h2', {}, tally.answers || tally.introduced ? 'Session complete' : 'Nothing to study right now'),
          tally.answers
            ? el('p', {}, `${tally.correct} of ${tally.answers} answers correct (${accuracy}%).`)
            : null,
          tally.introduced
            ? el('p', {}, `${tally.introduced} new ${tally.introduced === 1 ? 'word' : 'words'} started.`)
            : null,
        ),
        el('div', { class: 'btn-row btn-row-even' },
          el('a', { class: 'btn', href: '#/vocab/stats' }, 'Stats'),
          el('a', { class: 'btn btn-primary', href: '#/vocab' }, 'Done'),
        ),
      ]);
    }

    next();
  }, () => {
    // Only reached if the word files failed to download.
    if (alive) {
      stage.replaceChildren(el('p', { class: 'notice notice-bad' },
        'The word lists could not be loaded. Check your connection and reload the page.'));
    }
  });

  return () => {
    alive = false;
    window.removeEventListener('keydown', keyListener);
  };
}
