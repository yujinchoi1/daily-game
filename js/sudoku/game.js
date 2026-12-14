// game.js: the rules of a game in progress, and everything that is saved about sudoku.
// No page code, so the tests can run it. The screen that draws it is in play.js.
//
// A game:
//   { id, grade, puzzle, values, notes, seconds, hints, reveals, mistakes, undo }
//   puzzle:  the starting grid as 81 characters ("0" = empty); these cells cannot be changed
//   values:  the grid now, as 81 digits (0 = empty)
//   notes:   81 bit sets of pencil marks (see grid.js)
//   undo:    earlier contents of changed cells, newest last
//
// What is saved under "sudoku":
//   {
//     settings: { grade, check },         check = show wrong numbers straight away
//     current:  the game in progress, or null
//     played:   ids of puzzles already started, so they are not dealt again
//     results:  [{ t, grade, seconds, hints, reveals, mistakes, id }]   finished games
//   }

import { load, save } from '../store.js';
import { PEERS, ALL_DIGITS, bit, parseGrid } from './grid.js';

export const DEFAULT_SETTINGS = { grade: 'easy', check: true };
const UNDO_LIMIT = 300;

/** The rolling average looks at this many solves. */
export const WINDOW = 5;

// ---------- saving ----------

export function loadSudoku() {
  const saved = load('sudoku', {}) ?? {};
  return {
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    current: saved.current ?? null,
    played: Array.isArray(saved.played) ? saved.played : [],
    results: Array.isArray(saved.results) ? saved.results : [],
  };
}

export const saveSudoku = (data) => save('sudoku', data);

/** Delete all finished-game results. The game in progress and the list of played puzzles stay. */
export function clearResults() {
  saveSudoku({ ...loadSudoku(), results: [] });
}

// ---------- a game ----------

export function newGame(puzzleText, grade, id) {
  return {
    id,
    grade,
    puzzle: puzzleText,
    values: parseGrid(puzzleText),
    notes: new Array(81).fill(0),
    seconds: 0,
    hints: 0,
    reveals: 0,
    mistakes: 0,
    undo: [],
  };
}

/** Given numbers are part of the puzzle and cannot be changed. */
export const isGiven = (game, cell) => game.puzzle[cell] !== '0';

/** Remember the contents of some cells so the next change can be undone. */
function remember(game, cells) {
  game.undo.push(cells.map((cell) => ({ cell, value: game.values[cell], notes: game.notes[cell] })));
  if (game.undo.length > UNDO_LIMIT) game.undo.shift();
}

/**
 * Write a digit into a cell (or clear it with digit 0). Writing the digit that is
 * already there clears the cell. Pencil marks for that digit are removed from the
 * cell's row, column and box. Returns true if anything changed.
 */
export function setValue(game, cell, digit, solution) {
  if (isGiven(game, cell)) return false;
  const next = game.values[cell] === digit ? 0 : digit;
  if (next === 0 && game.values[cell] === 0 && game.notes[cell] === 0) return false;

  const touched = next ? PEERS[cell].filter((peer) => game.notes[peer] & bit(next)) : [];
  remember(game, [cell, ...touched]);

  game.values[cell] = next;
  game.notes[cell] = 0;
  for (const peer of touched) game.notes[peer] &= ~bit(next);
  if (next && solution && next !== solution[cell]) game.mistakes += 1;
  return true;
}

/** Add or remove a pencil mark. Only empty cells take pencil marks. */
export function toggleNote(game, cell, digit) {
  if (isGiven(game, cell) || game.values[cell]) return false;
  remember(game, [cell]);
  game.notes[cell] ^= bit(digit);
  return true;
}

/**
 * Fill in the pencil marks of every empty cell with all the digits that do not already
 * appear in its row, column or box. Existing marks are replaced. One undo takes it all back.
 * Returns true if anything changed.
 */
export function autoNotes(game) {
  const empty = [];
  const marks = [];
  for (let cell = 0; cell < 81; cell++) {
    if (game.values[cell]) continue;
    let mask = ALL_DIGITS;
    for (const peer of PEERS[cell]) if (game.values[peer]) mask &= ~bit(game.values[peer]);
    empty.push(cell);
    marks.push(mask);
  }
  if (empty.every((cell, i) => game.notes[cell] === marks[i])) return false;
  remember(game, empty);
  empty.forEach((cell, i) => { game.notes[cell] = marks[i]; });
  return true;
}

/** Clear a cell: its number, or if it has none, its pencil marks. */
export const erase = (game, cell) => setValue(game, cell, 0);

/** Take back the last change. Returns the cell that changed, or null if there was nothing to undo. */
export function undo(game) {
  const last = game.undo.pop();
  if (!last) return null;
  for (const { cell, value, notes } of last) {
    game.values[cell] = value;
    game.notes[cell] = notes;
  }
  return last[0].cell;
}

export const isFull = (game) => !game.values.includes(0);
export const isSolved = (game, solution) => game.values.every((value, cell) => value === solution[cell]);

/** The player's own entries that are wrong. */
export function wrongCells(game, solution) {
  const cells = [];
  for (let cell = 0; cell < 81; cell++) {
    if (!isGiven(game, cell) && game.values[cell] && game.values[cell] !== solution[cell]) cells.push(cell);
  }
  return cells;
}

/** How many times each digit is on the grid: digitCounts(game)[5] is the number of 5s. */
export function digitCounts(game) {
  const counts = new Array(10).fill(0);
  for (const value of game.values) counts[value] += 1;
  return counts;
}

// ---------- results and stats ----------

/** Record a finished game and clear the game in progress. Returns the saved result. */
export function recordResult(data, game, now = new Date()) {
  const result = {
    t: now.toISOString(),
    grade: game.grade,
    seconds: Math.round(game.seconds),
    hints: game.hints,
    reveals: game.reveals,
    mistakes: game.mistakes,
    id: game.id,
  };
  data.results.push(result);
  data.current = null;
  return result;
}

const mean = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

/**
 * The best time for a grade. A solve with no hints always beats one with hints,
 * since a hinted time is not a fair record.
 * Returns { seconds, withHints, t } or null if there are no solves.
 */
export function bestTime(results) {
  if (!results.length) return null;
  const clean = results.filter((r) => r.hints === 0);
  const pool = clean.length ? clean : results;
  const best = pool.reduce((a, b) => (b.seconds < a.seconds ? b : a));
  return { seconds: best.seconds, withHints: !clean.length, t: best.t };
}

/** For each solve, the average time of it and the ones before it (up to `size` in total). */
export function rollingTimes(seconds, size = WINDOW) {
  return seconds.map((_, i) => mean(seconds.slice(Math.max(0, i - size + 1), i + 1)));
}

/**
 * The numbers on the stats screen for one grade.
 *   { count, best, recent, change, hintsPerGame, hintFree }
 * recent is the average of the latest solves; change compares it with the ones before
 * (negative means faster, which is better).
 */
export function gradeStats(results, size = WINDOW) {
  if (!results.length) return { count: 0, best: null, recent: null, change: null, hintsPerGame: null, hintFree: 0 };
  const times = results.map((r) => r.seconds);
  const recent = mean(times.slice(-size));
  const earlier = times.slice(-2 * size, -size);
  return {
    count: results.length,
    best: bestTime(results),
    recent,
    change: earlier.length ? recent - mean(earlier) : null,
    hintsPerGame: mean(results.map((r) => r.hints)),
    hintFree: results.filter((r) => r.hints === 0).length,
  };
}

/**
 * How a newly finished game compares with earlier ones of the same grade.
 *   'first'  first solve of this grade
 *   'best'   a new best time (only possible without hints, unless every solve so far used hints)
 *   'none'   anything else
 */
export function judgeResult(earlier, result) {
  const previous = bestTime(earlier);
  if (!previous) return { kind: 'first', previous: null };
  const beats = result.seconds < previous.seconds;
  const fair = result.hints === 0 || previous.withHints;
  // A first hint-free solve replaces a hinted record even if it is slower.
  const firstClean = result.hints === 0 && previous.withHints;
  return { kind: (beats && fair) || firstClean ? 'best' : 'none', previous };
}

/** 754 -> "12:34" */
export function formatTime(seconds) {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
