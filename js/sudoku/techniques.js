// techniques.js: the solving techniques a person uses, written as code.
//
// Each technique looks at the grid and returns one "step", or null if it finds nothing:
//   {
//     technique: 'hidden-single',
//     place:     { cell, digit } or null         a number to write in
//     eliminate: [{ cell, digit }, ...]          candidates that can be crossed out
//     cells:     [...]                           the cells that form the pattern
//     houses:    [...]                           the rows, columns or boxes involved
//     explain:   'In row 3, 7 can only go in ...'
//   }
// The same code grades puzzles (which techniques does it take to finish?) and gives hints
// (what is the next step, and why?), so the grade and the hints always agree.
//
// The working state is { values, cands }: 81 digits (0 = empty) and, for each empty cell,
// its candidates as a set of bits (see grid.js).

import {
  HOUSES, ROWS, COLUMNS, BOXES, PEERS, DIGITS, ALL_DIGITS, bit, countBits, digitsOf,
  rowOf, colOf, boxOf, sees, houseName, cellName, listText,
} from './grid.js';

// Level 1 techniques are enough for Easy puzzles, level 2 for Medium, and so on.
export const TECHNIQUES = {
  'full-house': {
    name: 'Last empty cell', level: 1,
    about: 'A row, column or box with a single empty cell: it must hold the one number that is missing.',
  },
  'hidden-single': {
    name: 'Hidden single', level: 1,
    about: 'Within a row, column or box, a number that has only one cell left where it can go.',
  },
  'naked-single': {
    name: 'Naked single', level: 1,
    about: 'A cell where only one number is still possible, because the other eight already appear in its row, column or box.',
  },
  'locked-candidates': {
    name: 'Locked candidates', level: 2,
    about: 'When a number can only sit on one line inside a box (or in one box along a line), it is ruled out of the rest of that line (or box).',
  },
  'naked-pair': {
    name: 'Naked pair', level: 2,
    about: 'Two cells in the same row, column or box that can only hold the same two numbers. Those numbers are ruled out of the other cells there.',
  },
  'hidden-pair': {
    name: 'Hidden pair', level: 3,
    about: 'Two numbers that can only go in the same two cells of a row, column or box. Those two cells cannot hold anything else.',
  },
  'naked-triple': {
    name: 'Naked triple', level: 3,
    about: 'Three cells in a row, column or box that between them can only hold three numbers. Those numbers are ruled out of the other cells there.',
  },
  'hidden-triple': {
    name: 'Hidden triple', level: 3,
    about: 'Three numbers that can only go in the same three cells of a row, column or box. Those cells cannot hold anything else.',
  },
  'x-wing': {
    name: 'X-wing', level: 3,
    about: 'A number that, in two rows, can only be in the same two columns (or the other way round). It is ruled out of the rest of those columns.',
  },
  swordfish: {
    name: 'Swordfish', level: 4,
    about: 'Like an X-wing with three lines: a number that, in three rows, is confined to the same three columns is ruled out of the rest of those columns.',
  },
  'xy-wing': {
    name: 'XY-wing', level: 4,
    about: 'Three cells with two candidates each, linked through a pivot. Whatever the pivot is, one of the other two must be a certain number, so cells that see both cannot be it.',
  },
};

export const GRADES = ['easy', 'medium', 'hard', 'expert'];   // level 1, 2, 3, 4
export const gradeName = (grade) => grade[0].toUpperCase() + grade.slice(1);

// ---------- the working state ----------

/** Build the state for a grid: work out every empty cell's candidates. */
export function makeState(values) {
  const cands = new Array(81).fill(0);
  for (let cell = 0; cell < 81; cell++) {
    if (values[cell]) continue;
    let mask = ALL_DIGITS;
    for (const peer of PEERS[cell]) if (values[peer]) mask &= ~bit(values[peer]);
    cands[cell] = mask;
  }
  return { values: [...values], cands };
}

/** Write a digit into a cell and remove it from the candidates of every cell that sees it. */
export function place(state, cell, digit) {
  state.values[cell] = digit;
  state.cands[cell] = 0;
  for (const peer of PEERS[cell]) state.cands[peer] &= ~bit(digit);
}

/** Carry out a step: place its digit and cross out its eliminations. */
export function applyStep(state, step) {
  for (const { cell, digit } of step.eliminate) state.cands[cell] &= ~bit(digit);
  if (step.place) place(state, step.place.cell, step.place.digit);
}

// ---------- helpers ----------

/** Every way of choosing `size` items from a list. */
function combinations(list, size) {
  if (size === 0) return [[]];
  if (list.length < size) return [];
  const [first, ...rest] = list;
  return [
    ...combinations(rest, size - 1).map((combo) => [first, ...combo]),
    ...combinations(rest, size),
  ];
}

const cellsText = (cells) => listText(cells.map((cell) => `(${cellName(cell)})`));
const digitsText = (digits) => listText(digits.map(String));
const WORDS = { 2: 'two', 3: 'three' };
const linesText = (houses) => `${houses[0].type}s ${listText(houses.map((h) => String(h.index + 1)))}`;

/** The eliminations that would remove `mask` digits from `cells` (only those actually present). */
function eliminations(state, cells, mask) {
  const list = [];
  for (const cell of cells) {
    for (const digit of digitsOf(state.cands[cell] & mask)) list.push({ cell, digit });
  }
  return list;
}

// ---------- level 1: singles ----------

function fullHouse(state) {
  for (const house of HOUSES) {
    const empty = house.cells.filter((cell) => !state.values[cell]);
    if (empty.length !== 1) continue;
    const [cell] = empty;
    const [digit] = digitsOf(state.cands[cell]);
    if (!digit) continue;
    return {
      technique: 'full-house',
      place: { cell, digit },
      eliminate: [],
      cells: [cell],
      houses: [house],
      explain: `${capital(houseName(house))} has only one empty cell, so it must be the missing number, ${digit}.`,
    };
  }
  return null;
}

function hiddenSingle(state) {
  // Boxes first: a number with one place left in a box is the easiest kind to spot.
  for (const house of [...BOXES, ...ROWS, ...COLUMNS]) {
    for (const digit of DIGITS) {
      const spots = house.cells.filter((cell) => state.cands[cell] & bit(digit));
      if (spots.length !== 1) continue;
      const [cell] = spots;
      return {
        technique: 'hidden-single',
        place: { cell, digit },
        eliminate: [],
        cells: [cell],
        houses: [house],
        explain: `In ${houseName(house)}, ${digit} has only one place left: ${cellName(cell)}. `
          + `Every other empty cell there already has ${digit} in its row, column or box.`,
      };
    }
  }
  return null;
}

function nakedSingle(state) {
  for (let cell = 0; cell < 81; cell++) {
    if (countBits(state.cands[cell]) !== 1) continue;
    const [digit] = digitsOf(state.cands[cell]);
    return {
      technique: 'naked-single',
      place: { cell, digit },
      eliminate: [],
      cells: [cell],
      houses: [],
      explain: `The cell at ${cellName(cell)} can only be ${digit}: `
        + 'the other eight numbers already appear in its row, column or box.',
    };
  }
  return null;
}

// ---------- level 2 ----------

function lockedCandidates(state) {
  // Pointing: inside a box, a digit sits on a single row or column.
  for (const box of BOXES) {
    for (const digit of DIGITS) {
      const spots = box.cells.filter((cell) => state.cands[cell] & bit(digit));
      if (spots.length < 2) continue;
      for (const [lines, indexOf] of [[ROWS, rowOf], [COLUMNS, colOf]]) {
        if (!spots.every((cell) => indexOf(cell) === indexOf(spots[0]))) continue;
        const line = lines[indexOf(spots[0])];
        const eliminate = eliminations(state, line.cells.filter((cell) => boxOf(cell) !== box.index), bit(digit));
        if (!eliminate.length) continue;
        return {
          technique: 'locked-candidates',
          place: null,
          eliminate,
          cells: spots,
          houses: [box, line],
          explain: `In ${houseName(box)}, ${digit} can only be in ${houseName(line)}. `
            + `So ${digit} cannot go anywhere else in ${houseName(line)}.`,
        };
      }
    }
  }
  // Claiming: along a row or column, a digit sits inside a single box.
  for (const line of [...ROWS, ...COLUMNS]) {
    for (const digit of DIGITS) {
      const spots = line.cells.filter((cell) => state.cands[cell] & bit(digit));
      if (spots.length < 2 || !spots.every((cell) => boxOf(cell) === boxOf(spots[0]))) continue;
      const box = BOXES[boxOf(spots[0])];
      const eliminate = eliminations(state, box.cells.filter((cell) => !line.cells.includes(cell)), bit(digit));
      if (!eliminate.length) continue;
      return {
        technique: 'locked-candidates',
        place: null,
        eliminate,
        cells: spots,
        houses: [line, box],
        explain: `In ${houseName(line)}, ${digit} can only be in ${houseName(box)}. `
          + `So ${digit} cannot go anywhere else in ${houseName(box)}.`,
      };
    }
  }
  return null;
}

/** Naked pair (size 2) or triple (size 3): `size` cells that share only `size` candidates. */
function nakedSubset(state, size, technique) {
  for (const house of HOUSES) {
    const open = house.cells.filter((cell) => {
      const n = countBits(state.cands[cell]);
      return n >= 2 && n <= size;
    });
    for (const group of combinations(open, size)) {
      const mask = group.reduce((all, cell) => all | state.cands[cell], 0);
      if (countBits(mask) !== size) continue;
      const others = house.cells.filter((cell) => !group.includes(cell));
      const eliminate = eliminations(state, others, mask);
      if (!eliminate.length) continue;
      const digits = digitsOf(mask);
      return {
        technique,
        place: null,
        eliminate,
        cells: group,
        houses: [house],
        explain: `In ${houseName(house)}, the cells ${cellsText(group)} can only hold ${digitsText(digits)}. `
          + `Those ${WORDS[size]} numbers must go in those ${WORDS[size]} cells, so they are ruled out of the rest of ${houseName(house)}.`,
      };
    }
  }
  return null;
}

// ---------- level 3 ----------

/** Hidden pair or triple: `size` digits confined to the same `size` cells of a house. */
function hiddenSubset(state, size, technique) {
  for (const house of HOUSES) {
    const missing = DIGITS.filter((digit) => house.cells.some((cell) => state.cands[cell] & bit(digit)));
    for (const digits of combinations(missing, size)) {
      const mask = digits.reduce((all, digit) => all | bit(digit), 0);
      const group = house.cells.filter((cell) => state.cands[cell] & mask);
      if (group.length !== size) continue;
      const eliminate = eliminations(state, group, ALL_DIGITS & ~mask);
      if (!eliminate.length) continue;
      return {
        technique,
        place: null,
        eliminate,
        cells: group,
        houses: [house],
        explain: `In ${houseName(house)}, the numbers ${digitsText(digits)} can only go in the cells ${cellsText(group)}. `
          + 'So those cells cannot hold any other number.',
      };
    }
  }
  return null;
}

/** X-wing (size 2) and swordfish (size 3): a digit confined to the same lines both ways. */
function fish(state, size, technique) {
  for (const digit of DIGITS) {
    for (const [lines, crossLines, crossIndex] of [[ROWS, COLUMNS, colOf], [COLUMNS, ROWS, rowOf]]) {
      // For each line, where the digit can go, as a list of crossing-line numbers.
      const candidates = lines
        .map((line) => ({ line, at: line.cells.filter((cell) => state.cands[cell] & bit(digit)).map(crossIndex) }))
        .filter(({ at }) => at.length >= 2 && at.length <= size);

      for (const group of combinations(candidates, size)) {
        const crosses = [...new Set(group.flatMap(({ at }) => at))];
        if (crosses.length !== size) continue;
        const base = group.map(({ line }) => line);
        const cover = crosses.map((index) => crossLines[index]);
        const inBase = new Set(base.flatMap((line) => line.cells));
        const eliminate = eliminations(state, cover.flatMap((line) => line.cells).filter((cell) => !inBase.has(cell)), bit(digit));
        if (!eliminate.length) continue;
        return {
          technique,
          place: null,
          eliminate,
          cells: [...inBase].filter((cell) => state.cands[cell] & bit(digit)),
          houses: [...base, ...cover],
          explain: `In ${linesText(base)}, ${digit} can only be in ${linesText(cover)}. `
            + `Each of those ${base[0].type}s needs its ${digit} in one of those ${cover[0].type}s, which uses them all up, `
            + `so ${digit} is ruled out of the rest of ${linesText(cover)}.`,
        };
      }
    }
  }
  return null;
}

// ---------- level 4 ----------

function xyWing(state) {
  const pairs = [];
  for (let cell = 0; cell < 81; cell++) if (countBits(state.cands[cell]) === 2) pairs.push(cell);

  for (const pivot of pairs) {
    const wings = pairs.filter((cell) => sees(cell, pivot));
    for (const [first, second] of combinations(wings, 2)) {
      const [p, a, b] = [state.cands[pivot], state.cands[first], state.cands[second]];
      // The three cells hold three digits between them; each wing shares one digit with the
      // pivot, a different one each, and the wings share the third digit, z.
      if (countBits(p | a | b) !== 3) continue;
      const z = a & b & ~p;
      if (countBits(z) !== 1 || countBits(a & p) !== 1 || countBits(b & p) !== 1 || (a & p) === (b & p)) continue;

      const targets = [];
      for (let cell = 0; cell < 81; cell++) {
        if (cell !== pivot && cell !== first && cell !== second && sees(cell, first) && sees(cell, second)) targets.push(cell);
      }
      const eliminate = eliminations(state, targets, z);
      if (!eliminate.length) continue;
      const [zDigit] = digitsOf(z);
      return {
        technique: 'xy-wing',
        place: null,
        eliminate,
        cells: [pivot, first, second],
        houses: [],
        explain: `The cell at ${cellName(pivot)} can only be ${digitsOf(p).join(' or ')}. `
          + `If it is ${digitsOf(a & p)[0]}, the cell at ${cellName(first)} must be ${zDigit}; `
          + `if it is ${digitsOf(b & p)[0]}, the cell at ${cellName(second)} must be ${zDigit}. `
          + `Either way one of those two is ${zDigit}, so any cell that sees both of them cannot be ${zDigit}.`,
      };
    }
  }
  return null;
}

const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ---------- putting them in order ----------

// Tried from the top; the first technique that finds something wins.
const ORDER = [
  ['full-house', fullHouse],
  ['hidden-single', hiddenSingle],
  ['naked-single', nakedSingle],
  ['locked-candidates', lockedCandidates],
  ['naked-pair', (state) => nakedSubset(state, 2, 'naked-pair')],
  ['hidden-pair', (state) => hiddenSubset(state, 2, 'hidden-pair')],
  ['naked-triple', (state) => nakedSubset(state, 3, 'naked-triple')],
  ['hidden-triple', (state) => hiddenSubset(state, 3, 'hidden-triple')],
  ['x-wing', (state) => fish(state, 2, 'x-wing')],
  ['swordfish', (state) => fish(state, 3, 'swordfish')],
  ['xy-wing', xyWing],
];

/**
 * The next step a person could take, using techniques up to `maxLevel`.
 * Returns null when none of them finds anything.
 */
export function nextStep(state, maxLevel = 4) {
  for (const [id, find] of ORDER) {
    if (TECHNIQUES[id].level > maxLevel) continue;
    const step = find(state);
    if (step) return step;
  }
  return null;
}

/**
 * Solve a puzzle the way a person would and report how hard it was.
 * Returns { solved, level, grade, used } where `used` counts each technique needed.
 * If the techniques up to maxLevel are not enough, solved is false.
 */
export function gradePuzzle(values, maxLevel = 4) {
  const state = makeState(values);
  const used = {};
  let level = 0;
  let empty = state.values.filter((v) => !v).length;

  while (empty > 0) {
    const step = nextStep(state, maxLevel);
    if (!step) return { solved: false, level, grade: null, used };
    used[step.technique] = (used[step.technique] ?? 0) + 1;
    level = Math.max(level, TECHNIQUES[step.technique].level);
    applyStep(state, step);
    if (step.place) empty -= 1;
  }
  return { solved: true, level, grade: GRADES[Math.max(level, 1) - 1], used, values: state.values };
}
