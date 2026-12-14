// start.js: the first sudoku screen. Continue a game, or choose a difficulty and start a new one.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { go } from '../router.js';
import { GRADES, gradeName } from './techniques.js';
import { loadBank, remaining, nextPuzzle } from './bank.js';
import { loadSudoku, saveSudoku, newGame, formatTime } from './game.js';

// What each difficulty asks of you. Grades are set by the techniques a puzzle needs.
const GRADE_NOTES = {
  easy: 'Singles only: each step is a number with one place left, or a cell with one number left.',
  medium: 'Also needs locked candidates and naked pairs.',
  hard: 'Also needs hidden pairs, triples or an X-wing.',
  expert: 'Also needs a swordfish or an XY-wing.',
};

export function sudokuStartScreen({ outlet }) {
  const data = loadSudoku();
  let left = null;       // unplayed puzzles per grade, once the bank has loaded
  let alive = true;

  const gradeNote = el('p', { class: 'muted small' });
  const status = el('p', { class: 'muted small', role: 'status' });
  const newBox = el('div', { class: 'stack' });

  function refreshNote() {
    const { grade } = data.settings;
    let count = '';
    if (left && left[grade] > 0) count = ` ${left[grade]} ready-made puzzles left.`;
    // When they run out, new puzzles are generated as you go (it takes a moment longer).
    else if (left) count = ' You have played all the ready-made ones, so each new puzzle is generated for you.';
    gradeNote.textContent = `${GRADE_NOTES[grade]}${count}`;
  }

  const gradeChips = chipGroup({
    legend: 'Difficulty',
    name: 'sudoku-grade',
    options: GRADES.map((grade) => ({ value: grade, label: gradeName(grade) })),
    value: data.settings.grade,
    onChange(grade) {
      data.settings.grade = grade;
      saveSudoku(data);
      refreshNote();
    },
  });

  const checkChips = chipGroup({
    legend: 'Show wrong numbers straight away',
    name: 'sudoku-check',
    options: [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }],
    value: data.settings.check ? 'on' : 'off',
    onChange(value) {
      data.settings.check = value === 'on';
      saveSudoku(data);
    },
  });

  async function start() {
    newBox.replaceChildren(el('button', { class: 'btn btn-primary btn-block', type: 'button', disabled: true }, 'Finding a puzzle…'));
    try {
      const { grade } = data.settings;
      const puzzle = await nextPuzzle(grade, data.played);
      if (!alive) return;
      data.current = newGame(puzzle.text, grade, puzzle.id);
      data.played.push(puzzle.id);   // marked as played now, so it is never dealt again
      saveSudoku(data);
      go('/sudoku/play');
    } catch {
      showNewButton();
      status.textContent = 'A puzzle could not be made. Check your connection and try again.';
    }
  }

  function showNewButton() {
    const button = el('button', {
      class: `btn btn-block ${data.current ? '' : 'btn-primary'}`,
      type: 'button',
      // With a game in progress, ask first: starting another throws it away.
      onclick: () => (data.current ? confirmDiscard() : start()),
    }, 'New game');
    newBox.replaceChildren(button);
  }

  function confirmDiscard() {
    newBox.replaceChildren(
      el('div', { class: 'notice notice-bad' },
        el('p', {}, 'Starting a new game discards the one in progress.'),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn btn-danger', type: 'button', onclick: start }, 'Discard and start'),
          el('button', { class: 'btn', type: 'button', onclick: showNewButton }, 'Cancel'),
        ),
      ),
    );
  }

  refreshNote();
  showNewButton();

  outlet.append(
    page({
      title: 'Sudoku',
      back: { href: '#/', label: 'Home' },
      action: { href: '#/sudoku/stats', label: 'Stats' },
    },
      data.current
        ? el('div', { class: 'card' },
          el('h2', {}, 'Game in progress'),
          el('p', { class: 'muted' }, `${gradeName(data.current.grade)} · ${formatTime(data.current.seconds)} so far`),
          el('a', { class: 'btn btn-primary btn-block', href: '#/sudoku/play' }, 'Continue'),
        )
        : null,
      el('div', { class: 'stack' }, gradeChips.element, gradeNote),
      checkChips.element,
      el('div', { class: 'stack' }, newBox, status),
    ),
  );

  // The bank is only needed here for the "puzzles left" line, so it loads in the background.
  loadBank().then((bank) => {
    if (!alive) return;
    left = remaining(bank, data.played);
    refreshNote();
  }, () => {});

  return () => { alive = false; };
}
