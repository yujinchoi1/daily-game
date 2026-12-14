// play.js: the sudoku game screen: grid, number pad, pencil marks, undo, timer and hints.
// The rules live in game.js and the hints in hints.js; this file draws and listens.

import { el } from '../ui/dom.js';
import { keypad } from '../ui/keypad.js';
import { go } from '../router.js';
import { parseGrid, rowOf, colOf, sees, bit, DIGITS } from './grid.js';
import { solve } from './solver.js';
import { gradeName } from './techniques.js';
import { findHint } from './hints.js';
import {
  loadSudoku, saveSudoku, isGiven, setValue, toggleNote, autoNotes, erase, undo, isFull, isSolved,
  wrongCells, digitCounts, recordResult, judgeResult, formatTime,
} from './game.js';

export function sudokuPlayScreen({ outlet }) {
  const data = loadSudoku();
  const game = data.current;
  if (!game) {             // nothing in progress: back to the start screen
    go('/sudoku');
    return undefined;
  }
  const solution = solve(parseGrid(game.puzzle));

  // ----- state that is not saved -----
  let selected = game.values.indexOf(0);   // the cell the pad writes into (-1 = none)
  let notesMode = false;                   // pad writes pencil marks instead of numbers
  let hint = null;                         // the hint on show, from findHint()
  let hintLevel = 0;                       // 1 = where to look, 2 = technique, 3 = answer
  let finished = false;

  // ----- the parts of the screen -----
  const timeText = el('span', { class: 'tally' });
  const cells = Array.from({ length: 81 }, (_, cell) => el('button', {
    class: 'cell',
    type: 'button',
    'aria-label': `Row ${rowOf(cell) + 1}, column ${colOf(cell) + 1}`,
    onclick: () => {
      selected = cell;
      // On a phone the hint covers the number pad; tapping a cell puts the hint away
      // (its highlights stay) so the pad can be used. Hint brings it back.
      if (hint && hintIsOverlay()) hintBox.hidden = true;
      draw();
    },
  }));
  const grid = el('div', { class: 'sudoku-grid', role: 'grid' }, cells);
  const hintBox = el('div', { class: 'hint-panel', role: 'status' });

  const undoButton = el('button', { class: 'btn', type: 'button', onclick: doUndo }, 'Undo');
  const notesButton = el('button', { class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: toggleNotesMode }, 'Notes: off');
  const autoButton = el('button', { class: 'btn', type: 'button', onclick: doAutoNotes }, 'Auto notes');
  const hintButton = el('button', { class: 'btn', type: 'button', onclick: onHintButton }, 'Hint');
  const tools = el('div', { class: 'btn-row btn-row-even sudoku-tools' }, undoButton, notesButton, autoButton, hintButton);

  const pad = keypad({
    columns: 5,
    keys: [...DIGITS.map(String), { key: 'erase', label: '⌫', name: 'Erase' }],
    onKey: (key) => (key === 'erase' ? doErase() : enter(Number(key))),
  });
  const padKeys = [...pad.querySelectorAll('.key')];
  const controls = el('div', { class: 'stack' }, tools, pad);

  // ----- drawing -----
  function draw() {
    const wrong = new Set(data.settings.check || hint?.kind === 'mistake' ? wrongCells(game, solution) : []);
    const look = new Set(hint && hintLevel >= 1 ? (hint.kind === 'mistake' ? hint.cells : hint.look.cells) : []);
    const selectedValue = selected >= 0 ? game.values[selected] : 0;

    cells.forEach((node, cell) => {
      const value = game.values[cell];
      const classes = ['cell'];
      if (colOf(cell) % 3 === 2 && colOf(cell) < 8) classes.push('box-right');
      if (rowOf(cell) % 3 === 2 && rowOf(cell) < 8) classes.push('box-bottom');
      if (isGiven(game, cell)) classes.push('given');
      if (cell === selected) classes.push('selected');
      else if (selected >= 0 && sees(cell, selected)) classes.push('peer');
      if (value && value === selectedValue && cell !== selected) classes.push('same');
      if (wrong.has(cell)) classes.push('wrong');
      if (look.has(cell)) classes.push('look');
      if (hint?.kind === 'step' && hintLevel === 3 && cell === hint.cell) classes.push('target');
      node.className = classes.join(' ');

      if (value) {
        node.textContent = String(value);
      } else if (game.notes[cell]) {
        // Pencil marks: a tiny 3x3 layout with each digit in its usual place.
        node.replaceChildren(el('span', { class: 'notes' },
          DIGITS.map((digit) => el('span', {}, game.notes[cell] & bit(digit) ? String(digit) : ''))));
      } else {
        node.textContent = '';
      }
    });

    // A digit that is already on the grid nine times is greyed out on the pad.
    const counts = digitCounts(game);
    padKeys.forEach((key, i) => { if (i < 9) key.classList.toggle('key-done', counts[i + 1] >= 9); });
    undoButton.disabled = game.undo.length === 0;
    timeText.textContent = formatTime(game.seconds);
  }

  function save() {
    saveSudoku(data);
  }

  // ----- playing -----
  function afterChange() {
    hint = null;
    hintLevel = 0;
    hintBox.replaceChildren();
    hintBox.hidden = false;
    save();
    draw();
    if (isFull(game)) {
      if (isSolved(game, solution)) finish();
      else showMessage('The grid is full, but something is not right yet. Press Hint to see which numbers are wrong.');
    }
  }

  function enter(digit) {
    if (finished || selected < 0) return;
    const changed = notesMode ? toggleNote(game, selected, digit) : setValue(game, selected, digit, solution);
    if (changed) afterChange();
  }

  /** Pencil in every candidate for every empty cell, ready to be edited by hand. */
  function doAutoNotes() {
    if (finished) return;
    if (autoNotes(game)) afterChange();
  }

  function doErase() {
    if (finished || selected < 0) return;
    if (erase(game, selected)) afterChange();
  }

  function doUndo() {
    if (finished) return;
    const cell = undo(game);
    if (cell === null) return;
    selected = cell;
    afterChange();
  }

  function toggleNotesMode() {
    notesMode = !notesMode;
    notesButton.textContent = `Notes: ${notesMode ? 'on' : 'off'}`;
    notesButton.setAttribute('aria-pressed', String(notesMode));
    notesButton.classList.toggle('btn-primary', notesMode);
  }

  function move(rowStep, colStep) {
    if (selected < 0) { selected = 0; draw(); return; }
    const row = Math.min(8, Math.max(0, rowOf(selected) + rowStep));
    const col = Math.min(8, Math.max(0, colOf(selected) + colStep));
    selected = row * 9 + col;
    draw();
  }

  // ----- hints -----
  /**
   * On a narrow screen the hint panel is fixed to the bottom of the screen, over the
   * number pad, so that nothing moves when it opens (see css/sudoku.css). On a wide
   * screen it has its own place beside the grid.
   */
  const hintIsOverlay = () => getComputedStyle(hintBox).position === 'fixed';

  /** Put content in the hint panel, and keep an overlay panel from covering the grid. */
  function showInPanel(...nodes) {
    hintBox.replaceChildren(...nodes);
    hintBox.hidden = false;
    if (hintIsOverlay()) {
      const room = window.innerHeight - grid.getBoundingClientRect().bottom - 8;
      hintBox.style.maxHeight = `${Math.max(150, room)}px`;
    } else {
      hintBox.style.maxHeight = '';
    }
  }

  function showMessage(text) {
    showInPanel(el('div', { class: 'notice' },
      el('p', {}, text),
      el('div', { class: 'btn-row' }, el('button', { class: 'btn btn-small', type: 'button', onclick: closeHint }, 'Close'))));
  }

  function closeHint() {
    hint = null;
    hintLevel = 0;
    hintBox.replaceChildren();
    hintBox.hidden = false;
    draw();
  }

  /** The Hint button: bring back a hint that was put away, or give the next one. */
  function onHintButton() {
    if (hint && hintBox.hidden) {
      hintBox.hidden = false;
      return;
    }
    nextHint();
  }

  /** Each press of Hint (or "More help") reveals a little more of the same hint. */
  function nextHint() {
    if (finished) return;

    // Start a fresh hint if there is none, the last one is used up, or it was a
    // "wrong numbers" warning (which must be checked again each time).
    if (!hint || hintLevel >= 3 || hint.kind === 'mistake') {
      hint = findHint(game.values, solution);
      hintLevel = 1;
      if (hint.kind === 'solved') { hint = null; return; }
      if (hint.kind === 'step') game.hints += 1;   // counted once per hint, whatever its level
    } else if (hint.kind === 'step') {
      hintLevel += 1;
    }

    const close = el('button', { class: 'btn btn-small', type: 'button', onclick: closeHint }, 'Close');
    const more = (label) => el('button', { class: 'btn btn-small btn-primary', type: 'button', onclick: nextHint }, label);

    if (hint.kind === 'mistake') {
      const count = hint.cells.length;
      showInPanel(el('div', { class: 'notice notice-bad' },
        el('p', {}, `${count === 1 ? 'One number is' : `${count} numbers are`} wrong (highlighted). Remove ${count === 1 ? 'it' : 'them'} before asking for a hint.`),
        el('div', { class: 'btn-row' }, close)));
    } else if (hintLevel === 1) {
      showInPanel(el('div', { class: 'notice hint' },
        el('p', {}, hint.look.text),
        el('div', { class: 'btn-row' }, more('Which technique?'), close)));
    } else if (hintLevel === 2) {
      showInPanel(el('div', { class: 'notice hint' },
        el('p', {}, el('strong', {}, hint.name), `. ${hint.about}`),
        el('div', { class: 'btn-row' }, more('Show me'), close)));
    } else {
      // Level 3: write the number in and say why.
      if (game.values[hint.cell] !== hint.digit) setValue(game, hint.cell, hint.digit, solution);
      game.reveals += 1;
      selected = hint.cell;
      showInPanel(el('div', { class: 'notice hint' },
        el('p', {}, el('strong', {}, hint.name), `: ${hint.digit} goes in the outlined cell.`),
        hint.explain.map((sentence) => el('p', {}, sentence)),
        el('div', { class: 'btn-row' }, close)));
    }
    save();
    draw();
    // Beside the grid (wide screens) the panel may need scrolling into view; as an
    // overlay it is always in view.
    if (!hintIsOverlay()) hintBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

    if (hintLevel === 3 && isFull(game) && isSolved(game, solution)) finish();
  }

  // ----- the end -----
  function finish() {
    finished = true;
    const earlier = data.results.filter((r) => r.grade === game.grade);
    const result = recordResult(data, game);
    const { kind, previous } = judgeResult(earlier, result);
    save();
    selected = -1;
    draw();

    const hintsLine = result.hints
      ? `${result.hints} ${result.hints === 1 ? 'hint' : 'hints'} used.`
      : 'No hints used.';
    let record = null;
    if (kind === 'best') {
      record = el('p', { class: 'notice notice-good' },
        el('span', {}, el('strong', {}, 'New best time! '),
          previous.withHints ? 'Your first solve at this level without hints.' : `Your previous best was ${formatTime(previous.seconds)}.`));
    } else if (kind === 'first') {
      record = el('p', { class: 'notice' }, `Your first ${gradeName(result.grade)} solve. This is the time to beat.`);
    } else if (previous) {
      record = el('p', { class: 'notice' },
        `Your best ${gradeName(result.grade)} time is ${formatTime(previous.seconds)}${previous.withHints ? ' (with hints)' : ''}.`);
    }

    controls.replaceChildren(
      el('div', { class: 'result' },
        el('h2', { class: 'muted' }, `${gradeName(result.grade)} solved`),
        el('p', { class: 'result-score' }, formatTime(result.seconds)),
        el('p', { class: 'muted small' }, hintsLine),
        record,
        el('div', { class: 'btn-row result-actions' },
          el('a', { class: 'btn btn-primary', href: '#/sudoku' }, 'New game'),
          el('a', { class: 'btn', href: '#/sudoku/stats' }, 'Stats'),
        ),
      ),
    );
    hintBox.replaceChildren();
    controls.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ----- timer: counts only while the page is visible -----
  let lastTick = performance.now();
  let sinceSave = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    if (!finished && !document.hidden) {
      game.seconds += (now - lastTick) / 1000;
      timeText.textContent = formatTime(game.seconds);
      if ((sinceSave += 1) >= 5) { sinceSave = 0; save(); }
    }
    lastTick = now;
  }, 1000);

  // ----- keyboard -----
  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if ((event.metaKey || event.ctrlKey) && key === 'z') { event.preventDefault(); doUndo(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (key >= '1' && key <= '9') enter(Number(key));
    else if (key === '0' || key === 'backspace' || key === 'delete') doErase();
    else if (key === 'arrowup') move(-1, 0);
    else if (key === 'arrowdown') move(1, 0);
    else if (key === 'arrowleft') move(0, -1);
    else if (key === 'arrowright') move(0, 1);
    else if (key === 'n') toggleNotesMode();
    else if (key === 'u' || key === 'z') doUndo();
    else if (key === 'h') onHintButton();
    else if (key === 'a') doAutoNotes();
    else return;
    event.preventDefault();
  }
  window.addEventListener('keydown', onKeyDown);

  outlet.append(
    el('div', { class: 'page sudoku-page' },
      el('header', { class: 'topbar' },
        el('a', { class: 'topbar-link topbar-start', href: '#/sudoku' }, '‹ Back'),
        el('h1', {}, gradeName(game.grade)),
        el('span', { class: 'topbar-end' }, timeText),
      ),
      // On a wide screen these two sit side by side; on a narrow one, one above the other.
      el('div', { class: 'sudoku-layout' },
        grid,
        el('div', { class: 'sudoku-side' }, controls, hintBox),
      ),
    ),
  );
  draw();

  // Clean-up: stop the clock and save the time when leaving the screen.
  return () => {
    clearInterval(timer);
    window.removeEventListener('keydown', onKeyDown);
    if (!finished) save();
  };
}
