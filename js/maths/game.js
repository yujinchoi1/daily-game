// game.js: one timed round of mental maths.
// The next question appears the moment the typed answer is right; there is no Enter key.
//
// There are two kinds of round. A normal round asks questions from the chosen modes and
// its score is saved. A practice round (address ends in ?practice=1) asks the questions
// you have skipped before, mixed with similar ones; its score is not saved.

import { el } from '../ui/dom.js';
import { keypad } from '../ui/keypad.js';
import { go } from '../router.js';
import {
  makeQuestion, makePracticeQuestion, questionKey, isCorrect, modesText, levelName,
} from './questions.js';
import {
  loadMaths, addRound, roundsFor, judgeScore, groupOf, recordSkipProgress, practicePool,
} from './scores.js';

const COUNTDOWN_FROM = 3;       // "3, 2, 1" before the clock starts
const COUNTDOWN_STEP_MS = 700;
const MAX_TYPED = 8;            // longest answer that can be typed
const REVEAL_MS = 1000;         // how long a skipped question's answer stays on screen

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

export function mathsGameScreen({ outlet, params }) {
  const { settings, skipped: skippedBefore } = loadMaths();
  const practice = params.practice === '1';
  // Nothing to ask (no modes chosen, or nothing skipped yet): go back to the setup screen.
  if (practice ? !Object.keys(skippedBefore).length : !settings.modes.length) {
    go('/maths');
    return undefined;
  }

  // ----- state: everything that changes during a round -----
  // 'countdown' -> 'playing' -> 'done'. While a skipped question's answer is on show the
  // phase is 'reveal': the clock keeps running but typing is ignored.
  let phase = 'countdown';
  let score = 0;
  let skipped = [];          // the questions skipped this round
  let solved = [];           // questions from the skipped list answered correctly this round
  let onSkipList = new Set(); // names of the questions on the skipped list (see questionKey)
  let pool = [];             // practice rounds: the questions to draw from
  let revealTimer = null;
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

  // Skip sits between the question and the number pad. Like the pad keys it reacts the
  // moment it is touched; the second listener is for keyboard use (Tab, then Enter).
  const skipButton = el('button', { class: 'btn game-skip', type: 'button' },
    'Skip', el('span', { class: 'game-skip-key' }, 'Space'));
  skipButton.addEventListener('pointerdown', (event) => { event.preventDefault(); skip(); });
  skipButton.addEventListener('click', (event) => { if (event.detail === 0) skip(); });

  // ----- drawing -----
  function showScore() {
    scoreText.textContent = `Score ${score}`;
  }

  function showTyped() {
    answerText.textContent = typed;
    answerText.classList.toggle('empty', typed === '');
  }

  function nextQuestion() {
    question = practice
      ? makePracticeQuestion(pool, Math.random, question?.text)
      : makeQuestion(settings, Math.random, question?.text);
    typed = '';
    questionText.replaceChildren(questionNode(question));
    noteText.textContent = question.note ?? '';
    answerText.classList.remove('revealed');
    showTyped();
  }

  /**
   * Give up on the current question: show its answer for a moment, then move on.
   * The clock keeps running, and nothing is added to the score.
   */
  function skip() {
    if (phase !== 'playing') return;
    phase = 'reveal';
    skipped.push(question);
    onSkipList.add(questionKey(question.mode, question.parts));
    typed = '';
    answerText.textContent = String(question.answer);
    answerText.classList.remove('empty');
    answerText.classList.add('revealed');
    skipButton.disabled = true;

    revealTimer = setTimeout(() => {
      if (phase !== 'reveal') return;   // the round ended while the answer was showing
      phase = 'playing';
      skipButton.disabled = false;
      nextQuestion();
    }, REVEAL_MS);
  }

  // ----- the flow of a round -----
  function begin() {
    phase = 'countdown';
    score = 0;
    skipped = [];
    solved = [];
    // Read the skipped list afresh: the last round may have added to it.
    const saved = loadMaths().skipped;
    onSkipList = new Set(Object.keys(saved));
    pool = practicePool(saved);
    typed = '';
    question = null;
    showScore();
    timeText.textContent = formatTime(settings.seconds);
    timeBar.style.transition = 'none';
    timeBar.style.transform = 'scaleX(1)';
    pad.hidden = false;
    skipButton.hidden = false;
    skipButton.disabled = true;      // nothing to skip during the countdown
    stage.classList.remove('is-done');
    answerText.classList.remove('revealed');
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
    skipButton.disabled = false;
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
    clearTimeout(revealTimer);
    pad.hidden = true;
    skipButton.hidden = true;
    stage.classList.add('is-done');   // the summary may be long, so the stage can scroll

    // A normal round is compared with earlier rounds at exactly the same settings, then
    // saved. A practice round is not: its questions change, so its scores cannot be compared.
    let kind = 'practice';
    let previousBest = null;
    if (!practice) {
      const earlier = roundsFor(loadMaths().rounds, groupOf(settings));
      ({ kind, previousBest } = judgeScore(earlier, score));
      addRound(settings, score, skipped.length);
    }
    // Either way, remember what was skipped, and which skipped questions were answered this time.
    recordSkipProgress(skipped, solved);

    const messages = {
      practice: el('p', { class: 'notice' }, 'Practice rounds are not added to your scores.'),
      first: el('p', { class: 'notice' }, 'First round at these settings. This is the score to beat.'),
      best: el('p', { class: 'notice notice-good' },
        el('span', {}, el('strong', {}, 'New personal best! '), `Your previous best was ${previousBest}.`)),
      equal: el('p', { class: 'notice' }, `That equals your personal best of ${previousBest}.`),
      below: el('p', { class: 'notice' }, `Your personal best is ${previousBest}.`),
    };

    const againButton = el('button', { class: 'btn btn-primary', type: 'button', onclick: playAgain },
      practice ? 'Practise again' : 'Play again');
    stage.replaceChildren(
      el('div', { class: 'result' },
        el('h2', { class: 'muted' }, 'Time is up'),
        el('p', { class: 'result-score' }, String(score)),
        el('p', { class: 'muted small' }, practice
          ? `correct in ${settings.seconds} s · Practising your skips`
          : `correct in ${settings.seconds} s · ${modesText(settings.modes)} · ${levelName(settings.level)}`),
        el('p', { class: 'muted small' },
          skipped.length ? `${skipped.length} skipped` : 'None skipped'),
        messages[kind],
        el('div', { class: 'btn-row result-actions' },
          againButton,
          el('a', { class: 'btn', href: '#/maths/stats' }, 'Stats'),
          el('a', { class: 'btn', href: '#/maths' }, 'Settings'),
        ),
        // The questions that were skipped, with their answers, to show what to practise.
        skipped.length
          ? el('div', { class: 'card skipped-list' },
            el('h2', {}, `Skipped ${skipped.length === 1 ? 'question' : 'questions'}`),
            el('ul', {}, skipped.map((item) => el('li', {},
              el('span', {}, item.text),
              el('span', { class: 'num' }, `= ${item.answer}`,
                item.note?.includes('3 d.p.') ? el('span', { class: 'muted small' }, ' (3 d.p.)') : null),
            ))),
          )
          : null,
      ),
    );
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
      if (onSkipList.has(questionKey(question.mode, question.parts))) solved.push(question);
      showScore();
      nextQuestion();
    } else {
      showTyped();
    }
  }

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // After the round, Enter starts another. (Space is deliberately not used for this:
    // it is the skip key, and one press too many must not throw the summary away.)
    if (phase === 'done') {
      if (event.key === 'Enter') { event.preventDefault(); playAgain(); }
      return;
    }
    if (event.key === ' ') {      // Space skips; it must never scroll the page
      event.preventDefault();
      skip();
      return;
    }
    if (phase !== 'playing') return;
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
      skipButton,
      pad,
    ),
  );
  begin();

  // Clean-up: runs when leaving this screen, so no timer or listener is left behind.
  return () => {
    clearInterval(tickTimer);
    clearInterval(countdownTimer);
    clearTimeout(revealTimer);
    window.removeEventListener('keydown', onKeyDown);
  };
}
