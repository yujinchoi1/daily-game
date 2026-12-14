// stats.js: the vocabulary stats screen: words learned, words due, accuracy over time.

import { el, page } from '../ui/dom.js';
import { lineChart } from '../ui/linechart.js';
import { loadBank, deckName } from './decks.js';
import { dayString } from './srs.js';
import { resetSection } from '../ui/reset.js';
import { loadVocab, saveVocab, resetProgress, vocabStats, MATURE_DAYS } from './progress.js';

const WINDOW = 5;   // days averaged by the line on the chart

const shortDay = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const tile = (label, value, detail) => el('div', { class: 'stat' },
  el('span', { class: 'stat-label' }, label),
  el('span', { class: 'stat-value' }, value),
  el('span', { class: 'stat-detail' }, detail),
);

/** Average of each value with the ones before it (up to `size` in total). */
function rolling(values, size) {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - size + 1), i + 1);
    return slice.reduce((sum, n) => sum + n, 0) / slice.length;
  });
}

export function vocabStatsScreen({ outlet }) {
  const body = el('div', { class: 'content' }, el('p', { class: 'muted' }, 'Loading words…'));
  outlet.append(page({ title: 'Stats', back: { href: '#/vocab', label: 'Vocabulary' } }, body));
  let alive = true;

  loadBank().then((bank) => {
    if (!alive) return;
    const state = loadVocab();
    const stats = vocabStats(state, [...bank, ...state.custom], dayString());

    if (!stats.learned && !stats.answers) {
      body.replaceChildren(el('div', { class: 'card' },
        el('p', {}, 'Nothing here yet. Words learned, words due and your accuracy appear after your first study session.'),
        el('div', { class: 'btn-row' }, el('a', { class: 'btn btn-primary', href: '#/vocab' }, 'Start studying')),
      ));
      return;
    }

    const sections = [
      el('div', { class: 'stats' },
        tile('Words learned', String(stats.learned),
          stats.addedThisWeek ? `+${stats.addedThisWeek} in the last 7 days` : `of ${stats.total}`),
        tile('Due today', String(stats.due), stats.due ? 'ready to review' : 'all caught up'),
        tile('Accuracy', stats.accuracy === null ? '–' : `${stats.accuracy}%`,
          stats.accuracyLastWeek === null ? 'no answers yet' : `${stats.accuracyLastWeek}% over the last 7 study days`),
      ),
    ];

    // Accuracy for each day studied, with a rolling average to show the trend.
    if (stats.daily.length >= 2) {
      const smooth = rolling(stats.daily.map((d) => d.accuracy), WINDOW);
      sections.push(el('section', { class: 'card' },
        el('h2', {}, 'Accuracy per study day'),
        lineChart({
          points: stats.daily.map((d, i) => ({
            value: d.accuracy,
            smooth: smooth[i],
            label: `${shortDay(d.day)} · ${d.answers} answers`,
          })),
          valueName: '% correct that day',
          smoothName: `Average of last ${WINDOW} days`,
          startLabel: shortDay(stats.daily[0].day),
          endLabel: shortDay(stats.daily.at(-1).day),
          format: (n) => `${Math.round(n)}%`,
          summary: `Accuracy on each of ${stats.daily.length} study days. Overall ${stats.accuracy}%.`,
        }),
      ));
    }

    sections.push(el('section', { class: 'card' },
      el('h2', {}, 'Word lists'),
      el('table', { class: 'table' },
        el('thead', {}, el('tr', {},
          el('th', {}, 'List'), el('th', { class: 'right' }, 'Learned'),
          el('th', { class: 'right' }, 'Mature'), el('th', { class: 'right' }, 'Due'))),
        el('tbody', {}, stats.categories.map((row) => el('tr', {},
          el('td', {}, deckName(row.category)),
          el('td', { class: 'right num' }, `${row.learned} / ${row.total}`),
          el('td', { class: 'right num' }, String(row.mature)),
          el('td', { class: 'right num' }, String(row.due)),
        ))),
      ),
      el('p', { class: 'muted small' },
        `Learned: you have started the word. Mature: its next review is ${MATURE_DAYS} or more days away, so it has stuck.`),
    ));

    if (stats.hardest.length) {
      sections.push(el('section', { class: 'card' },
        el('h2', {}, 'Words you forget most'),
        el('table', { class: 'table' },
          el('thead', {}, el('tr', {},
            el('th', {}, 'Word'), el('th', { class: 'right' }, 'Forgotten'), el('th', { class: 'right' }, 'Correct'))),
          el('tbody', {}, stats.hardest.map((row) => el('tr', {},
            el('td', {}, row.word),
            el('td', { class: 'right num' }, `${row.lapses}×`),
            el('td', { class: 'right num' }, `${row.correct} of ${row.seen}`),
          ))),
        ),
      ));
    }

    sections.push(resetSection({
      what: 'your vocabulary progress (every word learned, its review schedule and your accuracy history)',
      keeps: 'Words you added yourself and your settings stay.',
      onReset() {
        resetProgress(state);
        saveVocab(state);
        outlet.replaceChildren();
        vocabStatsScreen({ outlet });   // draw the screen again, now empty
      },
    }));

    body.replaceChildren(...sections);
  }, () => {
    if (alive) {
      body.replaceChildren(el('p', { class: 'notice notice-bad' },
        'The word lists could not be loaded. Check your connection and reload the page.'));
    }
  });

  return () => { alive = false; };
}
