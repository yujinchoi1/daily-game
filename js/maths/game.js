// game.js: one timed round of mental maths.
// The next question appears the moment the typed answer is right; there is no Enter key.

import { el } from '../ui/dom.js';
import { keypad } from '../ui/keypad.js';
import { go } from '../router.js';
import { makeQuestion, isCorrect, modesText, levelName } from './questions.js';
import { loadMaths, addRound, roundsFor, judgeScore, groupOf } from './scores.js';

const COUNTDOWN_FROM = 3;       // "3, 2, 1" before the clock starts
const COUNTDOWN_STEP_MS = 700;
const MAX_TYPED = 8;            // longest answer that can be typed

/** 95 -> "1:35", 42 -> "42" */
function formatTime(seconds) {
  if (seconds < 60) return String(seconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Fractions are drawn stacked, one number above the other. */
function questionNode(question) {
  if (!question.fraction) return question.text;
  const { top, bottom } = question.fraction;
  return el('span', { class: 'frac', role: 'img', 'aria-label': `${top} over ${bottom}` },
    el('span', {}, String(top)),
    el('span', { class: 'frac-bottom' }, String(bottom)),
  );
}

export function mathsGameScreen({ outlet }) {
  const { settings } = loadMaths();
  if (!settings.modes.length) {   // nothing selected: go back and choose
    go('/maths');
    return undefined;
  }

  // ----- state: everything that changes during a round -----
  let phase = 'countdown';   // 'countdown' -> 'playing' -> 'done'
  let score = 0;
  let typed = '';
  let question = null;
  let endsAt = 0;            // clock reading at which the round ends
  let finishedAt = 0;
  let tickTimer = null;
  let countdownTimer = null;

  // ----- the parts of the screen -----
  const timeText = el('span', { class: 'game-time num' });
  const scoreText = el('span', { class: 'game-score num' });
  const timeBar = el('div', { class: 'game-bar-fill' });
  const stage = el('div', { class: 'game-stage' });
  const questionText = el('p', { class: 'game-question', 'aria-live': 'polite' });
  const noteText = el('p', { class: 'game-note muted' });
  const answerText = el('p', { class: 'game-answer num', 'aria-label': 'Your answer' });

  const pad = keypad({
    keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0',
      { key: 'back', label: '⌫', name: 'Delete' }],
    onKey: press,
  });

  // ----- drawing -----
  function showScore() {
    scoreText.textContent = `Score ${score}`;
  }

  function showTyped() {
    answerText.textContent = typed;
    answerText.classList.toggle('empty', typed === '');
  }

  function nextQuestion() {
    question = makeQuestion(settings, Math.random, question?.text);
    typed = '';
    questionText.replaceChildren(questionNode(question));
    noteText.textContent = question.note ?? '';
    showTyped();
  }

  // ----- the flow of a round -----
  function begin() {
    phase = 'countdown';
    score = 0;
    typed = '';
    question = null;
    showScore();
    timeText.textContent = formatTime(settings.seconds);
    timeBar.style.transition = 'none';
    timeBar.style.transform = 'scaleX(1)';
    pad.hidden = false;
    stage.replaceChildren(questionText, noteText, answerText);
    noteText.textContent = 'Get ready';
    showTyped();

    let count = COUNTDOWN_FROM;
    questionText.textContent = String(count);
    countdownTimer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        questionText.textContent = String(count);
      } else {
        clearInterval(countdownTimer);
        startPlaying();
      }
    }, COUNTDOWN_STEP_MS);
  }

  function startPlaying() {
    phase = 'playing';
    endsAt = performance.now() + settings.seconds * 1000;
    nextQuestion();

    // The bar shrinks by itself: the browser animates it over the whole round.
    timeBar.getBoundingClientRect();   // make the browser apply "scaleX(1)" before animating
    timeBar.style.transition = `transform ${settings.seconds}s linear`;
    timeBar.style.transform = 'scaleX(0)';

    // Check the clock ten times a second. Reading the real time (not counting ticks)
    // keeps the round the right length even if the browser slows the timer down.
    tickTimer = setInterval(() => {
      const msLeft = endsAt - performance.now();
      timeText.textContent = formatTime(Math.max(0, Math.ceil(msLeft / 1000)));
      if (msLeft <= 0) finish();
    }, 100);
  }

  function finish() {
    phase = 'done';
    finishedAt = performance.now();
    clearInterval(tickTimer);
    pad.hidden = true;

    // Compare with earlier rounds at exactly the same settings, then save this one.
    const earlier = roundsFor(loadMaths().rounds, groupOf(settings));
    const { kind, previousBest } = judgeScore(earlier, score);
    addRound(settings, score);

    const messages = {
      first: el('p', { class: 'notice' }, 'First round at these settings. This is the score to beat.'),
      best: el('p', { class: 'notice notice-good' },
        el('span', {}, el('strong', {}, 'New personal best! '), `Your previous best was ${previousBest}.`)),
      equal: el('p', { class: 'notice' }, `That equals your personal best of ${previousBest}.`),
      below: el('p', { class: 'notice' }, `Your personal best is ${previousBest}.`),
    };

    const againButton = el('button', { class: 'btn btn-primary', type: 'button', onclick: playAgain }, 'Play again');
    stage.replaceChildren(
      el('div', { class: 'result' },
        el('h2', { class: 'muted' }, 'Time is up'),
        el('p', { class: 'result-score' }, String(score)),
        el('p', { class: 'muted small' },
          `correct in ${settings.seconds} s · ${modesText(settings.modes)} · ${levelName(settings.level)}`),
        messages[kind],
        el('div', { class: 'btn-row result-actions' },
          againButton,
          el('a', { class: 'btn', href: '#/maths/stats' }, 'Stats'),
          el('a', { class: 'btn', href: '#/maths' }, 'Settings'),
        ),
      ),
    );
    againButton.focus();
  }

  function playAgain() {
    // Ignore key presses left over from the last second of typing.
    if (performance.now() - finishedAt < 600) return;
    begin();
  }

  // ----- input -----
  /** Handle one key from the on-screen pad or the keyboard. */
  function press(key) {
    if (phase !== 'playing') return;

    if (key === 'back') typed = typed.slice(0, -1);
    else if (key === 'clear') typed = '';
    else if (key === '.') { if (!typed.includes('.') && typed.length < MAX_TYPED) typed += '.'; }
    else if (typed.length < MAX_TYPED) typed += key;

    if (isCorrect(typed, question.answer)) {
      score += 1;
      showScore();
      nextQuestion();
    } else {
      showTyped();
    }
  }

  function onKeyDown(event) {
    if (phase !== 'playing' || event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[0-9]$/.test(event.key)) press(event.key);
    else if (event.key === '.' || event.key === ',') press('.');
    else if (event.key === 'Backspace') press('back');
    else if (event.key === 'Escape' || event.key === 'Delete') press('clear');
    else return;
    event.preventDefault();
  }
  window.addEventListener('keydown', onKeyDown);

  outlet.append(
    el('div', { class: 'page game' },
      el('header', { class: 'game-head' },
        el('a', { class: 'topbar-link', href: '#/maths' }, '‹ Quit'),
        timeText,
        scoreText,
      ),
      el('div', { class: 'game-bar' }, timeBar),
      stage,
      pad,
    ),
  );
  begin();

  // Clean-up: runs when leaving this screen, so no timer or listener is left behind.
  return () => {
    clearInterval(tickTimer);
    clearInterval(countdownTimer);
    window.removeEventListener('keydown', onKeyDown);
  };
}
