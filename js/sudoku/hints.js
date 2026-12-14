// hints.js: works out the next hint for a game in progress.
//
// A hint leads to one number that can be placed. It comes in three levels:
//   1. where to look      (cells to highlight, and a short sentence)
//   2. the technique      (its name and what it means)
//   3. the answer         (the cell, the digit, and why)
// The reasoning comes from techniques.js, the same code that graded the puzzle.

import { makeState, nextStep, applyStep, TECHNIQUES } from './techniques.js';
import { houseName, cellName } from './grid.js';

/** The cells a step's reasoning rests on: its pattern and the houses it sits in. */
const regionOf = (step) => new Set([...step.cells, ...step.houses.flatMap((house) => house.cells)]);

/**
 * Keep only the elimination steps that the final placement really depends on.
 * (The solver may have crossed out candidates elsewhere in the grid along the way;
 * mentioning those would only confuse.)
 */
function relevantSteps(chain) {
  const last = chain.at(-1);
  const kept = [last];
  // Cells where an earlier crossing-out matters to something we are keeping.
  const watched = regionOf(last);
  watched.add(last.place.cell);

  for (let i = chain.length - 2; i >= 0; i--) {
    const step = chain[i];
    if (step.eliminate.some(({ cell }) => watched.has(cell))) {
      kept.unshift(step);
      regionOf(step).forEach((cell) => watched.add(cell));
    }
  }
  return kept;
}

/**
 * The reasoning as a list of sentences, one per step.
 * When earlier steps have crossed candidates out, the last sentence says what that
 * leaves, rather than repeating the plain description of a single.
 */
function explainSteps(steps) {
  const sentences = steps.map((step) => step.explain);
  const last = steps.at(-1);
  if (steps.length > 1) {
    const { cell, digit } = last.place;
    sentences[sentences.length - 1] = last.technique === 'hidden-single'
      ? `Now ${digit} has only one place left in ${houseName(last.houses[0])}: ${cellName(cell)}.`
      : `That leaves ${digit} as the only number possible at ${cellName(cell)}.`;
  }
  return sentences;
}

/**
 * values:   the grid as it stands (given numbers plus the player's entries, 0 = empty)
 * solution: the finished grid
 *
 * Returns one of:
 *   { kind: 'solved' }
 *   { kind: 'mistake', cells }           some entries are wrong; they must go first
 *   { kind: 'step', cell, digit, technique, look: { cells, text }, name, about, explain: [..] }
 */
export function findHint(values, solution) {
  const wrong = [];
  for (let cell = 0; cell < 81; cell++) {
    if (values[cell] && values[cell] !== solution[cell]) wrong.push(cell);
  }
  if (wrong.length) return { kind: 'mistake', cells: wrong };
  if (!values.includes(0)) return { kind: 'solved' };

  // Follow the solver until it places a number, collecting the steps on the way.
  const state = makeState(values);
  const chain = [];
  for (;;) {
    const step = nextStep(state);
    if (!step) break;
    chain.push(step);
    applyStep(state, step);
    if (step.place) break;
  }

  if (!chain.length || !chain.at(-1).place) {
    // None of the techniques applies. This cannot happen with puzzles from this app,
    // but a hint should still be useful: reveal one cell from the solution.
    const cell = values.indexOf(0);
    return {
      kind: 'step',
      cell,
      digit: solution[cell],
      technique: null,
      look: { cells: [cell], text: 'Look at the highlighted cell.' },
      name: 'No simple technique found',
      about: 'None of the techniques this app knows applies here, so this hint reveals a number from the solution.',
      explain: [`The cell at ${cellName(cell)} is ${solution[cell]}.`],
    };
  }

  const steps = relevantSteps(chain);
  const last = steps.at(-1);
  // The hardest step is the one worth naming: it is the idea the player needs.
  const key = steps.reduce((hardest, step) =>
    (TECHNIQUES[step.technique].level > TECHNIQUES[hardest.technique].level ? step : hardest));

  // Level 1: point at the pattern without saying what it is.
  let look;
  if (key.houses.length) {
    const shown = key.houses.slice(0, 2);   // the first two are where the pattern sits
    const cells = [...new Set(shown.flatMap((house) => house.cells))];
    look = { cells, text: `Look at ${shown.map(houseName).join(' and ')}.` };
  } else {
    look = {
      cells: key.cells,
      text: key.cells.length === 1 ? 'Look at the highlighted cell.' : 'Look at the highlighted cells.',
    };
  }

  return {
    kind: 'step',
    cell: last.place.cell,
    digit: last.place.digit,
    technique: key.technique,
    look,
    name: TECHNIQUES[key.technique].name,
    about: TECHNIQUES[key.technique].about,
    explain: explainSteps(steps),
  };
}

