// build-sudoku-bank.js: generates the bank of ready-made puzzles in data/sudoku-bank.json.
//
//   node tools/build-sudoku-bank.js          200 puzzles per grade
//   node tools/build-sudoku-bank.js 50       50 puzzles per grade
//
// Making hard and expert puzzles means throwing away many attempts, which is too slow
// to do while you wait in the app. So they are made once here and shipped as a file.
// The app itself never runs this script. It takes a few minutes.
//
// Every puzzle is checked here before it is written: exactly one solution, and the
// stated grade. The same checks run again in "npm test".

import { writeFileSync } from 'node:fs';
import { tryGenerate, makeRandom } from '../js/sudoku/generator.js';
import { countSolutions } from '../js/sudoku/solver.js';
import { gradePuzzle, GRADES } from '../js/sudoku/techniques.js';
import { gridToText } from '../js/sudoku/grid.js';

const perGrade = Number(process.argv[2]) || 200;
const bank = { version: 1 };

GRADES.forEach((grade, index) => {
  const random = makeRandom(20261214 + index);   // a fixed seed: the same bank every time
  const puzzles = new Set();
  const started = Date.now();
  let attempts = 0;

  while (puzzles.size < perGrade) {
    attempts += 1;
    const made = tryGenerate(grade, random);
    if (!made) continue;
    if (countSolutions(made.puzzle) !== 1) throw new Error('A generated puzzle did not have exactly one solution');
    if (gradePuzzle(made.puzzle).grade !== grade) throw new Error('A generated puzzle had the wrong grade');
    puzzles.add(gridToText(made.puzzle));
  }

  bank[grade] = [...puzzles];
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`${grade}: ${puzzles.size} puzzles from ${attempts} attempts in ${seconds} s`);
});

const file = new URL('../data/sudoku-bank.json', import.meta.url);
// One puzzle per line keeps the file readable and its history small.
const lines = GRADES.map((grade) => `  "${grade}": [\n${bank[grade].map((p) => `    "${p}"`).join(',\n')}\n  ]`);
writeFileSync(file, `{\n  "version": ${bank.version},\n${lines.join(',\n')}\n}\n`);
console.log('written to data/sudoku-bank.json');
