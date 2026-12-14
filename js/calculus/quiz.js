// quiz.js: an endless run of calculus questions.
// Pick one of four options, see whether it was right, read the worked solution, move on.

import { el } from '../ui/dom.js';
import { loadKatex, renderTex, renderMixed } from '../ui/tex.js';
import { randomQuestion, topicName, kindName } from './generator.js';
import { ALL_TEMPLATES } from './templates/index.js';
import { loadCalculus, recordAnswer } from './progress.js';

export function calculusQuizScreen({ outlet }) {
  const { settings } = loadCalculus();
  const tally = { answered: 0, correct: 0 };
  const tallyText = el('span', { class: 'tally' });
  const stage = el('main', { class: 'content study' }, el('p', { class: 'muted' }, 'Loading…'));

  // The Next button lives in a bar fixed to the bottom of the screen, so it is always
  // in reach however long the worked solution is. It is hidden until a question is answered.
  const nextButton = el('button', {
    class: 'btn btn-primary btn-block', type: 'button', onclick: () => nextQuestion(),
  }, 'Next question');
  const nextBar = el('div', { class: 'action-bar', hidden: true },
    el('div', { class: 'action-bar-inner' }, nextButton));

  outlet.append(
    el('div', { class: 'page has-action-bar' },
      el('header', { class: 'topbar' },
        el('a', { class: 'topbar-link topbar-start', href: '#/calculus' }, '‹ End'),
        el('h1', {}, 'Calculus'),
        el('span', { class: 'topbar-end' }, tallyText),
      ),
      stage,
    ),
    nextBar,
  );

  let alive = true;
  let onKey = null;   // what the keyboard does at the moment
  const keyListener = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    onKey?.(event);
  };
  window.addEventListener('keydown', keyListener);

  function showTally() {
    tallyText.textContent = tally.answered ? `${tally.correct} / ${tally.answered}` : '';
  }

  function nextQuestion() {
    nextBar.hidden = true;
    let question = null;
    let failed = false;
    try {
      question = randomQuestion(ALL_TEMPLATES, settings);
    } catch (error) {
      // Should never happen (the tests try every template thousands of times),
      // but if it does, say so and offer another go instead of freezing.
      console.error(error);
      failed = true;
    }
    if (failed) {
      onKey = null;
      stage.replaceChildren(
        el('p', { class: 'notice notice-bad' }, 'That question could not be made.'),
        el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: () => nextQuestion() }, 'Try another'),
      );
      return;
    }
    if (!question) {
      onKey = null;
      stage.replaceChildren(
        el('p', { class: 'notice' }, 'No questions match your choices. Go back and choose at least one kind and one level.'),
        el('a', { class: 'btn btn-primary btn-block', href: '#/calculus' }, 'Back'),
      );
      return;
    }

    const prompt = el('div', { class: 'calc-prompt' });
    renderTex(prompt, question.promptTex, { display: true });

    const buttons = question.options.map((option, i) => {
      const button = el('button', { class: 'option', type: 'button', onclick: () => answer(i) });
      // \displaystyle draws fractions at full size, which is easier to read and to tap.
      renderTex(button, `\\displaystyle ${option.tex}`);
      return button;
    });

    const after = el('div', { class: 'stack' });   // filled in once an option is chosen

    function answer(index) {
      const chosen = question.options[index];
      buttons.forEach((button, i) => {
        button.disabled = true;
        if (question.options[i].correct) button.classList.add('option-right');
        else if (i === index) button.classList.add('option-wrong');
      });

      tally.answered += 1;
      if (chosen.correct) tally.correct += 1;
      showTally();
      recordAnswer(question, chosen.correct);

      // What went wrong, if anything.
      // The sentence goes in its own <span>, so its words and maths flow as one paragraph.
      const sentence = el('span', {});
      const verdict = el('p', { class: `notice ${chosen.correct ? 'notice-good' : 'notice-bad'}` }, sentence);
      if (chosen.correct) sentence.textContent = 'Correct.';
      else renderMixed(sentence, chosen.mistake, { fullSize: true });

      // The worked solution, one line per step, with fractions drawn at full size.
      const solution = el('div', { class: 'solution' },
        el('h2', {}, 'Worked solution'),
        question.steps.map((step) => {
          const line = el('p', {});
          renderMixed(line, step, { fullSize: true });
          return line;
        }),
        el('p', { class: 'solution-topic' }, `Topic: ${kindName(question.kind)}, ${topicName(question.topic).toLowerCase()}`),
      );

      after.replaceChildren(verdict, solution);
      nextBar.hidden = false;
      verdict.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      onKey = (event) => {
        if (event.key === 'Enter' || event.key === 'ArrowRight') nextQuestion();
      };
    }

    stage.replaceChildren(
      el('p', { class: 'study-title' }, question.title),
      prompt,
      el('div', { class: 'options calc-options' }, buttons),
      after,
    );
    window.scrollTo(0, 0);
    onKey = (event) => {
      const index = Number(event.key) - 1;   // keys 1 to 4 choose an option
      if (index >= 0 && index < buttons.length) answer(index);
    };
  }

  // Questions need KaTeX to be readable, so wait for it before showing the first one.
  // The wait is limited (see tex.js): two attempts, then a message with a button,
  // so a slow or dropped connection can never leave the screen on "Loading…".
  async function begin() {
    onKey = null;
    stage.replaceChildren(el('p', { class: 'muted' }, 'Loading…'));
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await loadKatex();
        if (alive) nextQuestion();
        return;
      } catch {
        if (!alive) return;
        if (attempt === 1) stage.replaceChildren(el('p', { class: 'muted' }, 'Still loading…'));
      }
    }
    stage.replaceChildren(
      el('p', { class: 'notice notice-bad' },
        'The maths display could not be loaded. Check your internet connection, then try again.'),
      el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: begin }, 'Try again'),
    );
  }
  begin();

  return () => {
    alive = false;
    window.removeEventListener('keydown', keyListener);
  };
}
