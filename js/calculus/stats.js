// stats.js: the calculus stats screen: accuracy by topic, and how it changes over time.

import { el, page } from '../ui/dom.js';
import { lineChart } from '../ui/linechart.js';
import { TOPICS, KINDS, topicName } from './generator.js';
import { resetSection } from '../ui/reset.js';
import { loadCalculus, clearAnswers, topicTable, accuracySeries, overall, RECENT } from './progress.js';

const shortDay = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const tile = (label, value, detail) => el('div', { class: 'stat' },
  el('span', { class: 'stat-label' }, label),
  el('span', { class: 'stat-value' }, value),
  detail,
);

/** "Derivatives: chain rule" */
const fullTopicName = (topic) => {
  const kind = KINDS.find((k) => k.id === topic.kind).name;
  return `${kind}: ${topic.name.toLowerCase()}`;
};

/** Short enough for a narrow table column: "today", "1d ago", "12d ago". */
function agoText(days) {
  return days === 0 ? 'today' : `${days}d ago`;
}

/** Compare recent answers with the overall figure: ▲ if better, ▼ if worse. */
function trendLine(recent, all, label) {
  const change = recent - all;
  if (change === 0) return el('span', { class: 'stat-detail' }, `${label}, level with overall`);
  const up = change > 0;
  return el('span', { class: `stat-detail ${up ? 'delta-up' : 'delta-down'}` },
    `${up ? '▲ +' : '▼ −'}${Math.abs(change)} points vs overall`);
}

export function calculusStatsScreen({ outlet }) {
  const { answers } = loadCalculus();
  const header = { title: 'Stats', back: { href: '#/calculus', label: 'Calculus' } };

  if (!answers.length) {
    outlet.append(page(header,
      el('div', { class: 'card' },
        el('p', {}, 'No answers yet. Your accuracy for each topic, and how it changes over time, appears here once you have answered some questions.'),
        el('div', { class: 'btn-row' }, el('a', { class: 'btn btn-primary', href: '#/calculus' }, 'Practise')),
      ),
    ));
    return;
  }

  const table = topicTable(answers);                       // practised topics, weakest first
  const practised = new Set(table.map((row) => row.topic));
  let chosen = 'all';                                      // which topic the chart shows

  const results = el('div', { class: 'content' });

  // ----- filter: stays put while the results are redrawn -----
  const picker = el('select', {
    id: 'calc-stats-topic',
    onchange: () => { chosen = picker.value; render(); },
  },
    el('option', { value: 'all' }, 'All topics'),
    // One group per kind, listing only the topics that have answers.
    KINDS.map((kind) => {
      const topics = TOPICS.filter((topic) => topic.kind === kind.id && practised.has(topic.id));
      return topics.length
        ? el('optgroup', { label: kind.name }, topics.map((topic) => el('option', { value: topic.id }, topic.name)))
        : null;
    }),
  );

  function render() {
    const selected = chosen === 'all' ? answers : answers.filter((a) => a.topic === chosen);
    const totals = overall(selected);
    const series = accuracySeries(selected);
    const title = chosen === 'all' ? 'All topics' : fullTopicName(TOPICS.find((t) => t.id === chosen));

    const sections = [
      el('div', { class: 'stats' },
        tile('Answered', String(totals.count), el('span', { class: 'stat-detail' }, title)),
        tile('Accuracy', `${totals.accuracy}%`, el('span', { class: 'stat-detail' }, 'all answers')),
        tile(`Last ${Math.min(RECENT, totals.count)}`, `${totals.recentAccuracy}%`,
          totals.count > RECENT
            ? trendLine(totals.recentAccuracy, totals.accuracy, 'recent')
            : el('span', { class: 'stat-detail' }, 'most recent answers')),
      ),
    ];

    if (series.length >= 2) {
      sections.push(el('section', { class: 'card' },
        el('h2', {}, `Accuracy over time: ${title.toLowerCase()}`),
        lineChart({
          points: series.map((point) => ({
            value: point.accuracy,
            smooth: point.recent,
            label: `${shortDay(point.day)} · ${point.count} ${point.count === 1 ? 'answer' : 'answers'}`,
          })),
          valueName: '% correct that day',
          smoothName: `% over the last ${RECENT} answers`,
          startLabel: shortDay(series[0].day),
          endLabel: shortDay(series.at(-1).day),
          format: (n) => `${Math.round(n)}%`,
          summary: `Accuracy for ${title} on ${series.length} days. Overall ${totals.accuracy}%.`,
        }),
        el('p', { class: 'muted small' },
          `A day with only a few answers jumps around, so watch the line: it covers the last ${RECENT} answers.`),
      ));
    } else {
      sections.push(el('p', { class: 'notice' },
        'The chart of accuracy over time appears once there are answers on two different days.'));
    }

    // Every practised topic, weakest first: this is where to look for what is rusty.
    sections.push(el('section', { class: 'card' },
      el('h2', {}, 'By topic, weakest first'),
      el('table', { class: 'table' },
        el('thead', {}, el('tr', {},
          el('th', {}, 'Topic'),
          el('th', { class: 'right' }, 'Correct'),
          el('th', { class: 'right' }, 'Last 10'),
          el('th', { class: 'right' }, 'Practised'))),
        el('tbody', {}, table.map((row) => el('tr', { class: row.topic === chosen ? 'current' : '' },
          el('td', {}, el('button', {
            class: 'link-button',
            type: 'button',
            onclick: () => {
              chosen = row.topic;
              picker.value = row.topic;
              render();
              window.scrollTo(0, 0);
            },
          }, fullTopicName(TOPICS.find((t) => t.id === row.topic) ?? { kind: row.kind, name: row.topic }))),
          el('td', { class: 'right num' }, `${row.accuracy}%`, el('div', { class: 'muted small' }, `of ${row.count}`)),
          el('td', { class: 'right num' }, `${row.recentAccuracy}%`),
          el('td', { class: 'right' }, agoText(row.daysSince)),
        ))),
      ),
      el('p', { class: 'muted small' }, 'Tap a topic to see its chart.'),
    ));

    const untouched = TOPICS.filter((topic) => !practised.has(topic.id));
    if (untouched.length) {
      sections.push(el('p', { class: 'muted small' },
        `Not practised yet: ${untouched.map(fullTopicName).join('; ')}.`));
    }

    results.replaceChildren(...sections);
  }

  render();
  outlet.append(page(header,
    el('div', { class: 'field' }, el('label', { for: 'calc-stats-topic' }, 'Topic'), picker),
    results,
    resetSection({
      what: 'every saved calculus answer',
      keeps: 'Your chosen question kinds and levels stay.',
      onReset() {
        clearAnswers();
        outlet.replaceChildren();
        calculusStatsScreen({ outlet });   // draw the screen again, now empty
      },
    }),
  ));
}
