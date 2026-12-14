// stats.js: the mental maths stats screen.
// For one exact combination of modes, difficulty and round length it shows the personal best, the recent average,
// a chart of every round, and a table of the same numbers.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { lineChart } from '../ui/linechart.js';
import { resetSection } from '../ui/reset.js';
import {
  clearRounds, skipStats, skipList,
  loadMaths, summarise, roundsFor, groupOf, groupKey, groupText,
  rollingAverage, recentTrend, bestScore, WINDOW,
} from './scores.js';

const oneDecimal = (n) => (Math.round(n * 10) / 10).toFixed(1);
const dayText = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const dayTimeText = (iso) => new Date(iso).toLocaleString('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

/** A small box with a label, one big number and an optional line underneath. */
function statTile(label, value, detail = null) {
  return el('div', { class: 'stat' },
    el('span', { class: 'stat-label' }, label),
    el('span', { class: 'stat-value' }, value),
    detail,
  );
}

/** "▲ +2.4 vs previous 5", coloured by direction. Arrow and sign carry the meaning too. */
function changeLine(change) {
  if (change === null) return el('span', { class: 'stat-detail' }, `Last ${WINDOW} rounds`);
  const rounded = Math.round(change * 10) / 10;
  if (rounded === 0) return el('span', { class: 'stat-detail' }, `Level with previous ${WINDOW}`);
  const up = rounded > 0;
  return el('span', { class: `stat-detail ${up ? 'delta-up' : 'delta-down'}` },
    `${up ? '▲ +' : '▼ −'}${oneDecimal(Math.abs(rounded))} vs previous ${WINDOW}`);
}

const SKIPS_SHOWN = 10;

/**
 * The questions skipped most often, across all settings. "Right since" counts the times
 * a question has been answered correctly after first being skipped, in any round.
 */
function skippedSection(skipped) {
  const list = skipList(skipped);
  if (!list.length) return null;
  const shown = list.slice(0, SKIPS_SHOWN);
  return el('section', { class: 'card' },
    el('h2', {}, 'Questions you skip most'),
    el('table', { class: 'table' },
      el('thead', {}, el('tr', {},
        el('th', {}, 'Question'), el('th', { class: 'right' }, 'Skipped'), el('th', { class: 'right' }, 'Right since'))),
      el('tbody', {}, shown.map((item) => el('tr', {},
        el('td', {}, item.text, el('span', { class: 'muted' }, ` = ${item.answer}`)),
        el('td', { class: 'right num' }, `${item.count}×`),
        el('td', { class: 'right num' }, `${item.right}×`),
      ))),
    ),
    el('p', { class: 'muted small' },
      list.length > shown.length
        ? `The ${shown.length} most skipped of ${list.length} different questions, from all settings.`
        : `${list.length} different ${list.length === 1 ? 'question' : 'questions'} skipped so far, from all settings.`),
    el('div', { class: 'btn-row' },
      el('a', { class: 'btn', href: '#/maths/play?practice=1' }, 'Practise my skips')),
  );
}

export function mathsStatsScreen({ outlet }) {
  const { rounds, settings, skipped } = loadMaths();
  const header = { title: 'Maths stats', back: { href: '#/maths', label: 'Maths' } };

  if (!rounds.length) {
    outlet.append(page(header,
      el('div', { class: 'card' },
        el('p', {}, 'No rounds yet. Your scores, personal bests and progress chart appear here after your first round.'),
        el('div', { class: 'btn-row' }, el('a', { class: 'btn btn-primary', href: '#/maths' }, 'Play a round')),
      ),
    ));
    return;
  }

  const groups = summarise(rounds);   // one per exact combination of settings, most recent first
  // Start on the settings currently chosen on the setup screen, if they have been played.
  const chosenKey = groupKey(groupOf(settings));
  let current = groups.find((group) => group.key === chosenKey) ?? groups[0];
  let show = '30';                    // how many rounds the chart covers: '30', '100' or 'all'

  const results = el('div', { class: 'content' });

  // ----- filters: these stay put while the results below are redrawn -----
  const picker = el('select', {
    id: 'maths-stats-settings',
    'aria-label': 'Settings to show',
    onchange: () => {
      current = groups[Number(picker.value)];
      renderResults();
    },
  }, groups.map((group, i) => el('option', { value: String(i) }, `${groupText(group)} (${group.count})`)));
  picker.value = String(groups.indexOf(current));

  const rangeChips = chipGroup({
    legend: 'Chart shows',
    name: 'maths-stats-range',
    options: [
      { value: '30', label: 'Last 30' },
      { value: '100', label: 'Last 100' },
      { value: 'all', label: 'All' },
    ],
    value: show,
    onChange(value) {
      show = value;
      renderResults();
    },
  });

  // ----- results for the chosen settings -----
  function renderResults() {
    const played = roundsFor(rounds, current);
    const scores = played.map((round) => round.score);
    const averages = rollingAverage(scores);
    const best = bestScore(played);
    const { recent, change } = recentTrend(scores);

    // The chart may show only the latest rounds, but averages and the best use all of them.
    const from = show === 'all' ? 0 : Math.max(0, played.length - Number(show));
    const points = played.slice(from).map((round, i) => ({
      value: round.score,
      smooth: averages[from + i],
      label: `Round ${from + i + 1} · ${dayTimeText(round.t)}${round.skips ? ` · ${round.skips} skipped` : ''}`,
    }));

    const firstBestIndex = scores.indexOf(best);
    const skips = skipStats(played);

    results.replaceChildren(
      el('div', { class: 'stats stats-four' },
        statTile('Personal best', String(best),
          el('span', { class: 'stat-detail' }, `Set on ${dayText(played[firstBestIndex].t)}`)),
        statTile('Recent average', oneDecimal(recent), changeLine(change)),
        statTile('Rounds', String(played.length),
          el('span', { class: 'stat-detail' }, `Since ${dayText(played[0].t)}`)),
        statTile('Skips per round', oneDecimal(skips.recent),
          el('span', { class: 'stat-detail' },
            `${played.length === 1 ? 'Last round' : `Last ${Math.min(WINDOW, played.length)} rounds`} · ${skips.total} in total`)),
      ),

      el('section', { class: 'card' },
        el('h2', {}, 'Score per round'),
        lineChart({
          points,
          valueName: 'Score',
          smoothName: `Average of last ${WINDOW}`,
          reference: { value: best, label: `Best ${best}` },
          startLabel: dayText(played[from].t),
          endLabel: dayText(played.at(-1).t),
          wholeNumbers: true,
          format: (n) => (Number.isInteger(n) ? String(n) : oneDecimal(n)),
          summary: `Scores for ${groupText(current)}: ${played.length} rounds, best ${best}, `
            + `average of the last ${Math.min(WINDOW, scores.length)} is ${oneDecimal(recent)}.`,
        }),
        el('p', { class: 'muted small' },
          `The line averages each round with the ${WINDOW - 1} before it, so one bad round does not hide the trend.`),
      ),

      // The same numbers as a table, newest first.
      el('details', { class: 'card' },
        el('summary', {}, `Every round (${played.length})`),
        el('table', { class: 'table' },
          el('thead', {}, el('tr', {},
            el('th', {}, 'When'), el('th', { class: 'right' }, 'Score'),
            el('th', { class: 'right' }, `Avg of ${WINDOW}`), el('th', { class: 'right' }, 'Skipped'))),
          el('tbody', {}, played.map((round, i) => el('tr', {},
            el('td', {}, dayTimeText(round.t), i === firstBestIndex ? el('span', { class: 'tag' }, 'Best') : null),
            el('td', { class: 'right num' }, String(round.score)),
            el('td', { class: 'right num' }, oneDecimal(averages[i])),
            el('td', { class: 'right num' }, String(round.skips)),
          )).reverse()),
        ),
      ),

      // Every combination of settings that has been played. Tapping one shows it above.
      el('section', { class: 'card' },
        el('h2', {}, 'All settings played'),
        el('table', { class: 'table' },
          el('thead', {}, el('tr', {},
            el('th', {}, 'Settings'), el('th', { class: 'right' }, 'Best'),
            el('th', { class: 'right' }, 'Recent'), el('th', { class: 'right' }, 'Rounds'))),
          el('tbody', {}, groups.map((group, i) => el('tr', { class: group === current ? 'current' : '' },
            el('td', {}, el('button', {
              class: 'link-button',
              type: 'button',
              onclick: () => {
                current = group;
                picker.value = String(i);
                renderResults();
                window.scrollTo(0, 0);
              },
            }, groupText(group))),
            el('td', { class: 'right num' }, String(group.best)),
            el('td', { class: 'right num' }, oneDecimal(group.recent)),
            el('td', { class: 'right num' }, String(group.count)),
          ))),
        ),
      ),
    );
  }

  renderResults();

  outlet.append(page(header,
    el('div', { class: 'filters' },
      el('div', { class: 'field' },
        el('label', { for: 'maths-stats-settings' }, 'Settings'),
        picker,
      ),
      rangeChips.element,
    ),
    results,
    skippedSection(skipped),
    resetSection({
      what: 'every saved mental maths round, for all modes and settings, and your list of skipped questions',
      keeps: 'Your chosen modes and difficulty stay.',
      onReset() {
        clearRounds();
        outlet.replaceChildren();
        mathsStatsScreen({ outlet });   // draw the screen again, now empty
      },
    }),
  ));
}
