// grid.js: the basic facts about a sudoku grid that every other sudoku file uses.
//
// The 81 cells are numbered 0 to 80, left to right and top to bottom.
// A grid is a list of 81 numbers: 0 for an empty cell, otherwise the digit 1 to 9.
// As text it is 81 characters, with "0" (or ".") for an empty cell.
//
// Candidates (the digits still possible in a cell) are stored as one number per cell
// using bits: bit 1 stands for the digit 1, bit 2 for the digit 2 and so on. That makes
// "remove 5 from the candidates" or "do these cells share a candidate" a single operation.

export const rowOf = (cell) => Math.floor(cell / 9);
export const colOf = (cell) => cell % 9;
export const boxOf = (cell) => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);

/** The bit that stands for a digit. */
export const bit = (digit) => 1 << digit;
export const ALL_DIGITS = 0b1111111110;   // bits 1 to 9 set
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** How many digits a candidate set holds. */
export function countBits(mask) {
  let count = 0;
  for (let m = mask; m; m &= m - 1) count += 1;
  return count;
}

/** The digits in a candidate set, as a list. */
export const digitsOf = (mask) => DIGITS.filter((digit) => mask & bit(digit));

// The 27 "houses": 9 rows, 9 columns and 9 boxes. Each is a list of its 9 cells.
export const HOUSES = [];
for (let n = 0; n < 9; n++) {
  HOUSES.push({ type: 'row', index: n, cells: DIGITS.map((d) => n * 9 + (d - 1)) });
}
for (let n = 0; n < 9; n++) {
  HOUSES.push({ type: 'column', index: n, cells: DIGITS.map((d) => (d - 1) * 9 + n) });
}
for (let n = 0; n < 9; n++) {
  const top = Math.floor(n / 3) * 3;
  const left = (n % 3) * 3;
  HOUSES.push({
    type: 'box',
    index: n,
    cells: DIGITS.map((d) => (top + Math.floor((d - 1) / 3)) * 9 + left + ((d - 1) % 3)),
  });
}
export const ROWS = HOUSES.slice(0, 9);
export const COLUMNS = HOUSES.slice(9, 18);
export const BOXES = HOUSES.slice(18, 27);

/** For each cell, the 20 other cells in its row, column and box. */
export const PEERS = Array.from({ length: 81 }, (_, cell) => {
  const set = new Set();
  for (const house of HOUSES) {
    if (house.cells.includes(cell)) house.cells.forEach((other) => set.add(other));
  }
  set.delete(cell);
  return [...set];
});

/** Do two cells share a row, column or box? */
export const sees = (a, b) => a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));

// ---------- text ----------

/** "530070000..." -> [5, 3, 0, 0, 7, ...] */
export const parseGrid = (text) => [...text].map((ch) => (ch >= '1' && ch <= '9' ? Number(ch) : 0));
export const gridToText = (values) => values.join('');

// ---------- names, for explanations ----------

const BOX_NAMES = [
  'top-left', 'top-middle', 'top-right',
  'middle-left', 'centre', 'middle-right',
  'bottom-left', 'bottom-middle', 'bottom-right',
];

/** "row 3", "column 7", "the top-left box" */
export function houseName(house) {
  if (house.type === 'box') return `the ${BOX_NAMES[house.index]} box`;
  return `${house.type} ${house.index + 1}`;
}

/** "row 3, column 7" */
export const cellName = (cell) => `row ${rowOf(cell) + 1}, column ${colOf(cell) + 1}`;

/** "2 and 7", "2, 5 and 7" */
export function listText(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
