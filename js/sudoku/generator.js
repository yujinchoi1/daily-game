// generator.js: makes new puzzles of a chosen difficulty.
//
// How: fill a whole grid at random, then take numbers away one pair at a time. A number
// is only removed if the puzzle can still be solved with the techniques allowed for the
// target difficulty. A puzzle a person can finish step by step always has exactly one
// solution, so that check covers uniqueness as well (the tests confirm it separately).
// Finally the puzzle is graded: it is kept only if the hardest technique it needs
// matches the difficulty asked for.

import { BOXES } from './grid.js';
import { solve } from './solver.js';
import { gradePuzzle, GRADES } from './techniques.js';

// Puzzles stop losing numbers once they are down to about this many clues.
// Fewer clues means more work, so the easier grades keep more.
const CLUE_FLOOR = { easy: [36, 40], medium: [0, 0], hard: [0, 0], expert: [0, 0] };

/** A source of random numbers that can be repeated from a seed (the "mulberry32" method). */
export function makeRandom(seed = Math.floor(Math.random() * 2 ** 32)) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** A complete, valid grid chosen at random. */
export function randomSolution(random) {
  const grid = new Array(81).fill(0);
  // The three boxes on the diagonal do not see each other, so each can be filled freely.
  for (const box of [BOXES[0], BOXES[4], BOXES[8]]) {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random);
    box.cells.forEach((cell, i) => { grid[cell] = digits[i]; });
  }
  const solved = solve(grid);
  // Swapping the names of the digits (all 1s become 7s, and so on) removes any pattern
  // left by the solver always trying small digits first.
  const names = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)];
  return solved.map((digit) => names[digit]);
}

/**
 * Try once to make a puzzle of the given grade ('easy', 'medium', 'hard' or 'expert').
 * Returns { puzzle, solution, grade, clues, used } or null if this attempt came out at
 * a different grade (the caller just tries again).
 */
export function tryGenerate(grade, random = makeRandom()) {
  const level = GRADES.indexOf(grade) + 1;
  const solution = randomSolution(random);
  const puzzle = [...solution];
  const [low, high] = CLUE_FLOOR[grade];
  const floor = low + Math.floor(random() * (high - low + 1));
  let clues = 81;

  // Remove cells in mirrored pairs (a cell and the one opposite it through the centre),
  // which gives the finished puzzle the symmetrical look of a hand-made one.
  for (const cell of shuffle([...Array(41).keys()], random)) {
    const pair = cell === 40 ? [40] : [cell, 80 - cell];
    if (clues - pair.length < floor) continue;

    const saved = pair.map((c) => puzzle[c]);
    pair.forEach((c) => { puzzle[c] = 0; });
    if (gradePuzzle(puzzle, level).solved) {
      clues -= pair.length;
    } else {
      pair.forEach((c, i) => { puzzle[c] = saved[i]; });   // needed: put it back
    }
  }

  const result = gradePuzzle(puzzle, level);
  if (!result.solved || result.level !== level) return null;
  return { puzzle, solution, grade, clues, used: result.used };
}

/** Keep trying until a puzzle of the wanted grade comes out (or attempts run out). */
export function generate(grade, random = makeRandom(), maxAttempts = 2000) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const made = tryGenerate(grade, random);
    if (made) return made;
  }
  return null;
}
