// home.js: the home screen, with one tile per mode.

import { el } from '../ui/dom.js';
import { isPersistent } from '../store.js';
import { loadMaths } from '../maths/scores.js';
import { loadVocab } from '../vocab/progress.js';
import { isDue, dayString } from '../vocab/srs.js';
import { loadCalculus, overall } from '../calculus/progress.js';
import { loadSudoku } from '../sudoku/game.js';

// The sudoku tile's symbol: a 3x3 grid with some squares filled in.
function miniGrid() {
  const filled = [0, 2, 4, 6, 7];
  const squares = Array.from({ length: 9 }, (_, i) =>
    el('span', { class: filled.includes(i) ? 'on' : '' }));
  return el('span', { class: 'mini-grid', 'aria-hidden': 'true' }, squares);
}

// One entry per tile. "note" is the small grey line under the title.
const MODES = [
  { id: 'maths',    title: 'Mental maths', glyph: '7×8',  note: 'Timed arithmetic rounds' },
  { id: 'vocab',    title: 'Vocabulary',   glyph: 'Aa',   note: 'Word cards on a spaced schedule' },
  { id: 'calculus', title: 'Calculus',     glyph: '∫dx',  note: 'Derivatives and integrals' },
  { id: 'sudoku',   title: 'Sudoku',       glyph: null,   note: 'Graded puzzles with hints' },
];

/** Once a mode has been used, its tile shows a line of progress instead of the description. */
function progressNote(modeId) {
  if (modeId === 'maths') {
    const count = loadMaths().rounds.length;
    if (count) return `${count} ${count === 1 ? 'round' : 'rounds'} played`;
  }
  if (modeId === 'vocab') {
    const cards = Object.values(loadVocab().cards);
    const due = cards.filter((card) => isDue(card, dayString())).length;
    if (cards.length) return `${cards.length} learned · ${due} due today`;
  }
  if (modeId === 'calculus') {
    const { count, accuracy } = overall(loadCalculus().answers);
    if (count) return `${count} answered · ${accuracy}% correct`;
  }
  if (modeId === 'sudoku') {
    const { results, current } = loadSudoku();
    if (current) return 'Game in progress';
    if (results.length) return `${results.length} solved`;
  }
  return null;
}

function tile(mode) {
  return el('a', { class: 'tile', href: `#/${mode.id}`, 'data-mode': mode.id },
    el('span', { class: 'tile-glyph', 'aria-hidden': 'true' }, mode.glyph ?? miniGrid()),
    el('span', { class: 'tile-title' }, mode.title),
    el('span', { class: 'tile-note' }, progressNote(mode.id) ?? mode.note),
  );
}

export function homeScreen({ outlet }) {
  outlet.append(
    el('div', { class: 'page' },
      el('header', { class: 'home-head' },
        el('h1', {}, 'Daily Game'),
        el('a', { class: 'topbar-link', href: '#/backup' }, 'Backup'),
      ),
      el('main', { class: 'content' },
        // Shown only if the browser will not keep data (some private-browsing modes).
        !isPersistent() && el('p', { class: 'notice notice-bad' },
          'This browser is not saving data, so progress will be lost when you close the page. ',
          'Leave private browsing to keep your progress.'),
        el('nav', { class: 'tiles', 'aria-label': 'Modes' }, MODES.map(tile)),
      ),
    ),
  );
}
