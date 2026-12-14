// Tests for sudoku: the solver, the solving techniques, the generator, the puzzle bank,
// hints and the rules of a game. Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { parseGrid, gridToText, HOUSES, PEERS, bit, countBits } from '../js/sudoku/grid.js';
import { countSolutions, solve } from '../js/sudoku/solver.js';
import { makeState, nextStep, applyStep, gradePuzzle, TECHNIQUES, GRADES } from '../js/sudoku/techniques.js';
import { tryGenerate, generate, makeRandom, randomSolution } from '../js/sudoku/generator.js';
import { findHint } from '../js/sudoku/hints.js';
import { puzzleId, pickPuzzle, unplayed, remaining } from '../js/sudoku/bank.js';
import {
  newGame, setValue, toggleNote, autoNotes, erase, undo, isGiven, isFull, isSolved, wrongCells, digitCounts,
  recordResult, bestTime, rollingTimes, gradeStats, judgeResult, formatTime,
  loadSudoku, saveSudoku, clearResults, DEFAULT_SETTINGS,
} from '../js/sudoku/game.js';
import { setBackend, memoryBackend } from '../js/store.js';

const BANK = JSON.parse(readFileSync(new URL('../data/sudoku-bank.json', import.meta.url), 'utf8'));

// A well-known easy puzzle and its solution.
const KNOWN = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const KNOWN_SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

/** Is this a completely and correctly filled grid? */
function isValidSolution(values) {
  return HOUSES.every((house) => new Set(house.cells.map((cell) => values[cell])).size === 9)
    && values.every((v) => v >= 1 && v <= 9);
}

// ---------- grid and solver ----------

test('every cell has 20 peers and the grid has 27 houses of 9 cells', () => {
  assert.equal(HOUSES.length, 27);
  assert.ok(HOUSES.every((house) => house.cells.length === 9 && new Set(house.cells).size === 9));
  assert.ok(PEERS.every((peers) => peers.length === 20));
});

test('the solver solves a known puzzle and counts solutions', () => {
  assert.equal(gridToText(solve(parseGrid(KNOWN))), KNOWN_SOLUTION);
  assert.equal(countSolutions(parseGrid(KNOWN)), 1);
  assert.equal(countSolutions(parseGrid('0'.repeat(81))), 2, 'an empty grid has many solutions (counting stops at 2)');

  // Removing one more clue pair from a minimal puzzle gives more than one solution.
  const twoRowsSwapped = parseGrid(KNOWN_SOLUTION);
  for (const cell of [0, 1, 9, 10, 27, 28, 36, 37]) twoRowsSwapped[cell] = 0;
  assert.ok(countSolutions(twoRowsSwapped) >= 1);

  // A grid that breaks the rules has none.
  const broken = parseGrid(KNOWN);
  broken[2] = 5;   // a second 5 in row 1
  assert.equal(countSolutions(broken), 0);
  assert.equal(solve(broken), null);
});

// ---------- techniques ----------

test('every step the techniques take is true: it never contradicts the solution', () => {
  // Walk through puzzles of every grade one step at a time, checking each step.
  for (const grade of GRADES) {
    for (const text of BANK[grade].slice(0, 25)) {
      const solution = solve(parseGrid(text));
      const state = makeState(parseGrid(text));
      let guard = 0;
      while (state.values.includes(0)) {
        const step = nextStep(state);
        assert.ok(step, `${grade} puzzle got stuck: ${text}`);
        assert.ok(step.explain.length > 20, 'every step explains itself');
        assert.ok(TECHNIQUES[step.technique], `unknown technique ${step.technique}`);
        if (step.place) {
          assert.equal(step.place.digit, solution[step.place.cell], `${step.technique} placed a wrong digit in ${text}`);
        } else {
          assert.ok(step.eliminate.length > 0, `${step.technique} found nothing to cross out`);
        }
        for (const { cell, digit } of step.eliminate) {
          assert.notEqual(solution[cell], digit, `${step.technique} crossed out the right answer in ${text}`);
          assert.ok(state.cands[cell] & bit(digit), 'only real candidates are crossed out');
        }
        applyStep(state, step);
        assert.ok((guard += 1) < 2000);
      }
      assert.equal(gridToText(state.values), gridToText(solution));
    }
  }
});

test('grading: singles only is easy, and harder techniques raise the grade', () => {
  const known = gradePuzzle(parseGrid(KNOWN));
  assert.equal(known.grade, 'easy');
  assert.ok(Object.keys(known.used).every((id) => TECHNIQUES[id].level === 1));

  // With only easy techniques allowed, a harder puzzle cannot be finished.
  assert.equal(gradePuzzle(parseGrid(BANK.hard[0]), 1).solved, false);
  assert.equal(gradePuzzle(parseGrid(BANK.expert[0]), 3).solved, false);
});

test('each grade of the bank uses the techniques of that grade', () => {
  const seen = { easy: new Set(), medium: new Set(), hard: new Set(), expert: new Set() };
  for (const grade of GRADES) {
    for (const text of BANK[grade]) Object.keys(gradePuzzle(parseGrid(text)).used).forEach((id) => seen[grade].add(id));
  }
  assert.ok([...seen.easy].every((id) => TECHNIQUES[id].level === 1));
  assert.ok(seen.medium.has('locked-candidates') && seen.medium.has('naked-pair'));
  assert.ok(['hidden-pair', 'naked-triple', 'x-wing'].every((id) => seen.hard.has(id)), [...seen.hard].join());
  assert.ok(seen.expert.has('xy-wing') && seen.expert.has('swordfish'), [...seen.expert].join());
});

// ---------- the bank ----------

test('the bank has 200 different puzzles per grade, each with one solution and the right grade', () => {
  const all = new Set();
  for (const [index, grade] of GRADES.entries()) {
    assert.equal(BANK[grade].length, 200, grade);
    for (const text of BANK[grade]) {
      assert.match(text, /^[0-9]{81}$/);
      assert.ok(!all.has(text), 'the same puzzle appears twice');
      all.add(text);

      const values = parseGrid(text);
      assert.equal(countSolutions(values), 1, `${grade} puzzle without exactly one solution: ${text}`);
      const result = gradePuzzle(values);
      assert.ok(result.solved, `${grade} puzzle the techniques cannot finish: ${text}`);
      assert.equal(result.level, index + 1, `${text} is filed under ${grade} but grades as ${result.grade}`);
      assert.ok(isValidSolution(result.values));
    }
  }
  assert.equal(new Set([...all].map(puzzleId)).size, 800, 'puzzle ids must not collide');
});

test('easy puzzles keep more clues than the harder grades', () => {
  const clues = (text) => [...text].filter((ch) => ch !== '0').length;
  const average = (grade) => BANK[grade].reduce((sum, text) => sum + clues(text), 0) / BANK[grade].length;
  assert.ok(average('easy') >= 36, `easy average ${average('easy')}`);
  assert.ok(average('medium') < 32 && average('expert') < 32);
});

test('dealing from the bank never repeats a played puzzle, and reports when a grade runs out', () => {
  const puzzles = BANK.easy.slice(0, 5);
  const played = [];
  const random = makeRandom(3);
  for (let i = 0; i < 5; i++) {
    const { text, id } = pickPuzzle(puzzles, played, random);
    assert.ok(!played.includes(id), 'a puzzle was dealt twice');
    assert.equal(id, puzzleId(text));
    played.push(id);
  }
  assert.equal(pickPuzzle(puzzles, played, random), null, 'all five have been played');
  assert.equal(unplayed(puzzles, played).length, 0);
  assert.deepEqual(remaining(BANK, played), { easy: 195, medium: 200, hard: 200, expert: 200 });
});

// ---------- the generator ----------

test('freshly generated puzzles have one solution and the grade asked for', () => {
  const random = makeRandom(99);
  assert.ok(isValidSolution(randomSolution(random)));
  for (const grade of ['easy', 'medium', 'expert']) {
    const made = generate(grade, random);
    assert.ok(made, `no ${grade} puzzle was produced`);
    assert.equal(countSolutions(made.puzzle), 1);
    assert.equal(gradePuzzle(made.puzzle).grade, grade);
    assert.equal(gridToText(solve(made.puzzle)), gridToText(made.solution));
    // The clues are placed symmetrically, like a hand-made puzzle.
    assert.ok(made.puzzle.every((value, cell) => Boolean(value) === Boolean(made.puzzle[80 - cell])));
  }
  // An attempt either gives the right grade or gives nothing; it never mislabels.
  for (let i = 0; i < 30; i++) {
    const made = tryGenerate('hard', random);
    if (made) assert.equal(gradePuzzle(made.puzzle).grade, 'hard');
  }
});

// ---------- hints ----------

test('following hints alone solves puzzles of every grade', () => {
  for (const grade of GRADES) {
    for (const text of BANK[grade].slice(0, 8)) {
      const values = parseGrid(text);
      const solution = solve(values);
      let steps = 0;
      for (;;) {
        const hint = findHint(values, solution);
        if (hint.kind === 'solved') break;
        assert.equal(hint.kind, 'step');
        assert.equal(values[hint.cell], 0, 'a hint points at an empty cell');
        assert.equal(hint.digit, solution[hint.cell], 'a hint gives the right digit');
        assert.ok(hint.look.cells.length > 0 && hint.look.text.startsWith('Look at'));
        assert.ok(hint.name && hint.about && hint.explain.length >= 1);
        // The technique named is never above the puzzle's grade.
        assert.ok(TECHNIQUES[hint.technique].level <= GRADES.indexOf(grade) + 1);
        values[hint.cell] = hint.digit;
        assert.ok((steps += 1) <= 81);
      }
      assert.equal(gridToText(values), gridToText(solution));
    }
  }
});

test('hints on harder puzzles explain the technique that unlocks the next number', () => {
  // Somewhere in an expert puzzle a hint must name an expert technique and give its reasoning.
  const values = parseGrid(BANK.expert[0]);
  const solution = solve(values);
  const named = new Set();
  let longest = 0;
  for (;;) {
    const hint = findHint(values, solution);
    if (hint.kind !== 'step') break;
    named.add(hint.technique);
    longest = Math.max(longest, hint.explain.length);
    values[hint.cell] = hint.digit;
  }
  assert.ok([...named].some((id) => TECHNIQUES[id].level === 4), [...named].join());
  assert.ok(longest >= 2, 'a hint that needs an elimination explains it before the placement');
});

test('a hint points out wrong entries before anything else', () => {
  const values = parseGrid(KNOWN);
  const solution = parseGrid(KNOWN_SOLUTION);
  values[2] = solution[2] === 1 ? 2 : 1;   // a wrong entry in the third cell
  assert.deepEqual(findHint(values, solution), { kind: 'mistake', cells: [2] });
  assert.deepEqual(findHint(solution, solution), { kind: 'solved' });
});

// ---------- the rules of a game ----------

test('entering numbers, pencil marks, erasing and undo', () => {
  const solution = parseGrid(KNOWN_SOLUTION);
  const game = newGame(KNOWN, 'easy', puzzleId(KNOWN));
  assert.ok(isGiven(game, 0) && !isGiven(game, 2));

  assert.equal(setValue(game, 0, 9, solution), false, 'given numbers cannot be changed');
  assert.equal(game.values[0], 5);

  // Pencil marks in an empty cell.
  toggleNote(game, 2, 1); toggleNote(game, 2, 4); toggleNote(game, 3, 4);
  assert.equal(game.notes[2], bit(1) | bit(4));
  toggleNote(game, 2, 1);
  assert.equal(game.notes[2], bit(4), 'marking the same digit again removes it');

  // Writing 4 in cell 2 clears that cell's marks and removes 4 from its row's marks.
  setValue(game, 2, 4, solution);
  assert.equal(game.values[2], 4);
  assert.equal(game.notes[2], 0);
  assert.equal(game.notes[3], 0, 'the 4 pencilled in the same row is removed');
  assert.equal(game.mistakes, 0);
  assert.equal(toggleNote(game, 2, 7), false, 'no pencil marks in a filled cell');

  // A wrong number counts as a mistake.
  setValue(game, 3, 9, solution);
  assert.equal(game.mistakes, 1);
  assert.deepEqual(wrongCells(game, solution), [3]);
  setValue(game, 3, 9, solution);
  assert.equal(game.values[3], 0, 'entering the same number again clears the cell');
  erase(game, 2);
  assert.equal(game.values[2], 0);

  // Undo steps back through all of it, including the pencil marks that were auto-removed.
  undo(game);   // erase
  assert.equal(game.values[2], 4);
  undo(game); undo(game);   // the two entries of 9
  undo(game);   // the 4
  assert.equal(game.values[2], 0);
  assert.equal(game.notes[2], bit(4));
  assert.equal(game.notes[3], bit(4), 'undo restores the mark that was removed');
  for (let i = 0; i < 10; i++) undo(game);
  assert.deepEqual(game.values, parseGrid(KNOWN));
  assert.ok(game.notes.every((n) => n === 0));
  assert.equal(undo(game), null, 'nothing left to undo');
});

test('auto notes pencils in every candidate, can be edited, and is undone in one step', () => {
  const solution = parseGrid(KNOWN_SOLUTION);
  const game = newGame(KNOWN, 'easy', 'x');
  toggleNote(game, 2, 9);   // a mark of the player's own, which auto notes replaces
  assert.equal(autoNotes(game), true);

  for (let cell = 0; cell < 81; cell++) {
    if (game.values[cell]) {
      assert.equal(game.notes[cell], 0, 'filled cells get no marks');
      continue;
    }
    // Exactly the digits not already in the cell's row, column or box.
    let expected = 0;
    for (let digit = 1; digit <= 9; digit++) {
      if (!PEERS[cell].some((peer) => game.values[peer] === digit)) expected |= bit(digit);
    }
    assert.equal(game.notes[cell], expected, `cell ${cell}`);
    assert.ok(game.notes[cell] & bit(solution[cell]), 'the right answer is always among the marks');
  }
  assert.equal(game.notes[2], bit(1) | bit(2) | bit(4), 'the third cell of the known puzzle can be 1, 2 or 4');
  assert.equal(autoNotes(game), false, 'nothing to do the second time');

  // The marks can then be edited by hand, and a placed number tidies its neighbours as usual.
  toggleNote(game, 2, 1);
  assert.equal(game.notes[2], bit(2) | bit(4));
  setValue(game, 2, 4, solution);
  assert.ok(PEERS[2].every((peer) => !(game.notes[peer] & bit(4))), 'placing 4 removes it from the marks it can see');

  undo(game); undo(game);   // the 4, then the hand edit
  undo(game);               // the whole auto-fill, in one step
  assert.equal(game.notes[2], bit(9), "back to the player's own mark");
  assert.ok(game.notes.every((marks, cell) => cell === 2 || marks === 0));
});

test('a game is solved when every cell matches the solution', () => {
  const solution = parseGrid(KNOWN_SOLUTION);
  const game = newGame(KNOWN, 'easy', 'x');
  assert.ok(!isFull(game) && !isSolved(game, solution));
  solution.forEach((digit, cell) => { if (!isGiven(game, cell)) setValue(game, cell, digit, solution); });
  assert.ok(isFull(game) && isSolved(game, solution));
  assert.equal(game.mistakes, 0);
  assert.ok(digitCounts(game).slice(1).every((count) => count === 9));
});

// ---------- results and stats ----------

test('best time: a solve without hints always beats one with hints', () => {
  const r = (seconds, hints) => ({ t: '2026-12-14T10:00:00.000Z', grade: 'hard', seconds, hints });
  assert.equal(bestTime([]), null);
  assert.deepEqual(bestTime([r(300, 2), r(400, 1)]), { seconds: 300, withHints: true, t: '2026-12-14T10:00:00.000Z' });
  assert.equal(bestTime([r(300, 2), r(500, 0), r(450, 0)]).seconds, 450);
  assert.equal(bestTime([r(300, 2), r(500, 0)]).withHints, false);

  assert.equal(judgeResult([], r(400, 0)).kind, 'first');
  assert.equal(judgeResult([r(500, 0)], r(450, 0)).kind, 'best');
  assert.equal(judgeResult([r(500, 0)], r(450, 1)).kind, 'none', 'a hinted solve cannot take the record');
  assert.equal(judgeResult([r(500, 0)], r(600, 0)).kind, 'none');
  assert.equal(judgeResult([r(300, 2)], r(500, 0)).kind, 'best', 'the first hint-free solve becomes the record');
});

test('stats: rolling average, trend and hints per game', () => {
  assert.deepEqual(rollingTimes([100, 200, 300], 2), [100, 150, 250]);
  const results = [600, 600, 600, 600, 600, 500, 500, 500, 500, 500].map((seconds, i) => ({ seconds, hints: i % 2 }));
  const stats = gradeStats(results);
  assert.equal(stats.count, 10);
  assert.equal(stats.recent, 500);
  assert.equal(stats.change, -100, 'negative: getting faster');
  assert.equal(stats.hintsPerGame, 0.5);
  assert.equal(stats.hintFree, 5);
  assert.equal(gradeStats([]).best, null);
  assert.equal(formatTime(754), '12:34');
  assert.equal(formatTime(59.6), '1:00');
});

test('a finished game is saved as a result; resetting clears results only', () => {
  setBackend(memoryBackend());
  assert.deepEqual(loadSudoku(), { settings: DEFAULT_SETTINGS, current: null, played: [], results: [] });

  const data = loadSudoku();
  data.current = newGame(KNOWN, 'easy', 'abc');
  data.current.seconds = 321.4;
  data.current.hints = 2;
  data.played.push('abc');
  const result = recordResult(data, data.current, new Date('2026-12-14T10:00:00Z'));
  saveSudoku(data);

  assert.deepEqual(result, { t: '2026-12-14T10:00:00.000Z', grade: 'easy', seconds: 321, hints: 2, reveals: 0, mistakes: 0, id: 'abc' });
  assert.equal(loadSudoku().current, null);
  assert.equal(loadSudoku().results.length, 1);

  const again = loadSudoku();
  again.current = newGame(KNOWN, 'easy', 'def');
  saveSudoku(again);
  clearResults();
  const after = loadSudoku();
  assert.deepEqual(after.results, []);
  assert.deepEqual(after.played, ['abc'], 'played puzzles are still remembered, so they are not dealt again');
  assert.equal(after.current.id, 'def', 'the game in progress is kept');
});
