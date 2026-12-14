// solver.js: a fast solver that simply tries possibilities ("backtracking").
// It is not how a person solves; it is used to prove that a puzzle has exactly one solution.

import { PEERS, bit, ALL_DIGITS, countBits } from './grid.js';

/**
 * Count the solutions of a grid, stopping once `limit` have been found.
 * countSolutions(grid) === 1 means the puzzle is a proper sudoku.
 * If `found` is given, the first solution is written into it.
 */
export function countSolutions(values, limit = 2, found = null) {
  const grid = [...values];

  // Candidates for every empty cell, from the digits its peers already hold.
  const candidates = new Array(81).fill(0);
  for (let cell = 0; cell < 81; cell++) {
    if (grid[cell]) continue;
    let mask = ALL_DIGITS;
    for (const peer of PEERS[cell]) if (grid[peer]) mask &= ~bit(grid[peer]);
    candidates[cell] = mask;
  }
  // A grid that already breaks the rules has no solutions.
  for (let cell = 0; cell < 81; cell++) {
    if (grid[cell] && PEERS[cell].some((peer) => grid[peer] === grid[cell])) return 0;
  }

  let count = 0;

  function search() {
    // Choose the empty cell with the fewest candidates: it narrows the search fastest.
    let best = -1;
    let bestCount = 10;
    for (let cell = 0; cell < 81; cell++) {
      if (grid[cell]) continue;
      const n = countBits(candidates[cell]);
      if (n === 0) return;             // dead end: nothing fits here
      if (n < bestCount) { best = cell; bestCount = n; if (n === 1) break; }
    }
    if (best === -1) {                 // no empty cells left: a solution
      count += 1;
      if (found && count === 1) for (let i = 0; i < 81; i++) found[i] = grid[i];
      return;
    }

    for (let digit = 1; digit <= 9 && count < limit; digit++) {
      if (!(candidates[best] & bit(digit))) continue;

      // Place the digit, remembering which peers lose it as a candidate.
      grid[best] = digit;
      const saved = candidates[best];
      candidates[best] = 0;
      const changed = [];
      for (const peer of PEERS[best]) {
        if (!grid[peer] && candidates[peer] & bit(digit)) {
          candidates[peer] &= ~bit(digit);
          changed.push(peer);
        }
      }

      search();

      // Undo the placement before trying the next digit.
      for (const peer of changed) candidates[peer] |= bit(digit);
      candidates[best] = saved;
      grid[best] = 0;
    }
  }

  search();
  return count;
}

/** The solution of a grid as a list of 81 digits, or null if it has none. */
export function solve(values) {
  const solution = new Array(81).fill(0);
  return countSolutions(values, 1, solution) ? solution : null;
}

export const hasUniqueSolution = (values) => countSolutions(values, 2) === 1;
