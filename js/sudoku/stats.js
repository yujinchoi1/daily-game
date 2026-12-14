// stats.js: the sudoku stats screen: solve times per difficulty over time,
// best times, and how many hints were used.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { lineChart } from '../ui/linechart.js';
import { resetSection } from '../ui/reset.js';
import { GRADES, gradeName } from './techniques.js';
import {
  loadSudoku, clearResults, gradeStats, rollingTimes, formatTime, WINDOW,
} from './game.js';

const dayText = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const tile = (label, value, detail) => el('div', { class: 'stat' },
  el('span', { class: 'stat-label' }, label),
  el('span', { class: 'stat-value' }, value),
  detail,
);
const detail = (text, extra = '') => el('span', { class: `stat-detail ${extra}` }, text);

/** For times, lower is better: a fall is shown in the "good" colour. */
function changeLine(change) {
  if (change === null) return detail(`Last ${WINDOW} solves`);
  const rounded = Math.round(change);
  if (rounded === 0) return detail(`Level with previous ${WINDOW}`);
  const faster = rounded < 0;
  return detail(`${faster ? '▼ −' : '▲ +'}${formatTime(Math.abs(rounded))} vs previous ${WINDOW}`, faster ? 'delta-up' : 'delta-down');
}

export function sudokuStatsScreen({ outlet }) {
  const { results, settings } = loadSudoku();
  const header = { title: 'Stats', back: { href: '#/sudoku', label: 'Sudoku' } };

  if (!results.length) {
    outlet.append(page(header,
      el('div', { class: 'card' },
        el('p', {}, 'No solved puzzles yet. Your solve times, best times and hint counts for each difficulty appear here once you finish a puzzle.'),
        el('div', { class: 'btn-row' }, el('a', { class: 'btn btn-primary', href: '#/sudoku' }, 'Play')),
      ),
    ));
    return;
  }

  const byGrade = (grade) => results.filter((r) => r.grade === grade);
  // Start on the difficulty currently chosen, if it has solves; otherwise the latest one played.
  let grade = byGrade(settings.grade).length ? settings.grade : results.at(-1).grade;

  const content = el('div', { class: 'content' });

  const gradeChips = chipGroup({
    legend: 'Difficulty',
    name: 'sudoku-stats-grade',
    options: GRADES.map((g) => ({ value: g, label: gradeName(g) })),
    value: grade,
    onChange(value) { grade = value; render(); },
  });

  function render() {
    const solves = byGrade(grade);
    if (!solves.length) {
      content.replaceChildren(el('p', { class: 'notice' }, `No ${gradeName(grade)} puzzles solved yet.`), overview());
      return;
    }

    const stats = gradeStats(solves);
    const averages = rollingTimes(solves.map((r) => r.seconds));
    const bestIndex = solves.findIndex((r) => r.t === stats.best.t);

    const sections = [
      el('div', { class: 'stats' },
        tile('Best time', formatTime(stats.best.seconds),
          detail(stats.best.withHints ? `With hints · ${dayText(stats.best.t)}` : `No hints · ${dayText(stats.best.t)}`)),
        tile('Recent average', formatTime(stats.recent), changeLine(stats.change)),
        tile('Hints per game', stats.hintsPerGame.toFixed(1),
          detail(`${stats.hintFree} of ${stats.count} solved without`)),
      ),
    ];

    sections.push(el('section', { class: 'card' },
      el('h2', {}, `${gradeName(grade)}: solve time per puzzle`),
      lineChart({
        // The chart works in minutes so the axis gets round numbers; times are shown as m:ss.
        points: solves.map((r, i) => ({
          value: r.seconds / 60,
          smooth: averages[i] / 60,
          label: `${dayText(r.t)} · ${r.hints ? `${r.hints} ${r.hints === 1 ? 'hint' : 'hints'}` : 'no hints'}`,
        })),
        valueName: 'Solve time',
        smoothName: `Average of last ${WINDOW}`,
        reference: { value: stats.best.seconds / 60, label: `Best ${formatTime(stats.best.seconds)}` },
        startLabel: dayText(solves[0].t),
        endLabel: dayText(solves.at(-1).t),
        format: (minutes) => formatTime(minutes * 60),
        tickFormat: (minutes) => formatTime(minutes * 60),
        summary: `${gradeName(grade)} solve times for ${solves.length} puzzles. Best ${formatTime(stats.best.seconds)}, `
          + `recent average ${formatTime(stats.recent)}.`,
      }),
      el('p', { class: 'muted small' }, 'Lower is better. The line averages each solve with the four before it.'),
    ));

    sections.push(el('details', { class: 'card' },
      el('summary', {}, `Every ${gradeName(grade)} solve (${solves.length})`),
      el('table', { class: 'table' },
        el('thead', {}, el('tr', {},
          el('th', {}, 'When'), el('th', { class: 'right' }, 'Time'), el('th', { class: 'right' }, 'Hints'))),
        el('tbody', {}, solves.map((r, i) => el('tr', {},
          el('td', {}, dayText(r.t), i === bestIndex ? el('span', { class: 'tag' }, 'Best') : null),
          el('td', { class: 'right num' }, formatTime(r.seconds)),
          el('td', { class: 'right num' }, String(r.hints)),
        )).reverse()),
      ),
    ));

    sections.push(overview());
    content.replaceChildren(...sections);
  }

  /** One line per difficulty. Tapping a name shows that difficulty above. */
  function overview() {
    return el('section', { class: 'card' },
      el('h2', {}, 'All difficulties'),
      el('table', { class: 'table' },
        el('thead', {}, el('tr', {},
          el('th', {}, 'Difficulty'), el('th', { class: 'right' }, 'Solved'),
          el('th', { class: 'right' }, 'Best'), el('th', { class: 'right' }, 'Recent'), el('th', { class: 'right' }, 'Hints'))),
        el('tbody', {}, GRADES.map((g) => {
          const stats = gradeStats(byGrade(g));
          return el('tr', { class: g === grade ? 'current' : '' },
            el('td', {}, el('button', {
              class: 'link-button',
              type: 'button',
              onclick: () => { grade = g; gradeChips.set(g); render(); window.scrollTo(0, 0); },
            }, gradeName(g))),
            el('td', { class: 'right num' }, String(stats.count)),
            el('td', { class: 'right num' }, stats.best ? formatTime(stats.best.seconds) : '–'),
            el('td', { class: 'right num' }, stats.recent === null ? '–' : formatTime(stats.recent)),
            el('td', { class: 'right num' }, stats.hintsPerGame === null ? '–' : stats.hintsPerGame.toFixed(1)),
          );
        })),
      ),
      el('p', { class: 'muted small' }, 'Best: fastest solve without hints, where there is one. Hints: average per game.'),
    );
  }

  render();
  outlet.append(page(header,
    gradeChips.element,
    content,
    resetSection({
      what: 'every saved sudoku result (times and hint counts, for all difficulties)',
      keeps: 'A game in progress stays, and puzzles you have played are still not dealt again.',
      onReset() {
        clearResults();
        outlet.replaceChildren();
        sudokuStatsScreen({ outlet });   // draw the screen again, now empty
      },
    }),
  ));
}
