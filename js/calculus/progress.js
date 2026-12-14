// progress.js: saved calculus answers, and the numbers worked out from them.
// No page code, so the tests can run it.
//
// What is saved under "calculus":
//   {
//     settings: { kinds: ['derivative', 'integral'], levels: ['easy', 'medium', 'hard'] },
//     answers:  [{ t, id, topic, kind, level, ok }]     one per question answered, oldest first
//   }
// "t" is the date and time; "id" is the template the question came from; "ok" is true if correct.

import { load, save } from '../store.js';

export const DEFAULT_SETTINGS = {
  kinds: ['derivative', 'integral'],
  levels: ['easy', 'medium', 'hard'],
};

/** The running accuracy on the chart looks at this many answers. */
export const RECENT = 20;

export function loadCalculus() {
  const saved = load('calculus', {}) ?? {};
  return {
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    answers: Array.isArray(saved.answers) ? saved.answers : [],
  };
}

export function saveSettings(settings) {
  save('calculus', { ...loadCalculus(), settings });
}

/** Save the result of one question. */
export function recordAnswer(question, ok, now = new Date()) {
  const data = loadCalculus();
  data.answers.push({
    t: now.toISOString(),
    id: question.templateId,
    topic: question.topic,
    kind: question.kind,
    level: question.level,
    ok,
  });
  save('calculus', data);
}

/** Delete every saved answer. The settings are kept. */
export function clearAnswers() {
  save('calculus', { ...loadCalculus(), answers: [] });
}

// ---------- working things out ----------

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);

/** The calendar day of a saved time, in local time, as "YYYY-MM-DD". */
function localDay(time) {
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Whole calendar days from one time to another. */
function daysBetween(earlier, later) {
  const midnight = (time) => {
    const date = new Date(time);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };
  return Math.round((midnight(later) - midnight(earlier)) / 86400000);
}

/**
 * One row per topic that has been practised, weakest first:
 *   { topic, kind, count, correct, accuracy, recentAccuracy, daysSince }
 * recentAccuracy covers the topic's latest 10 answers; daysSince is how long ago it was last practised.
 */
export function topicTable(answers, now = new Date()) {
  const byTopic = new Map();
  for (const answer of answers) {
    if (!byTopic.has(answer.topic)) byTopic.set(answer.topic, []);
    byTopic.get(answer.topic).push(answer);
  }
  return [...byTopic.entries()]
    .map(([topic, list]) => {
      const correct = list.filter((a) => a.ok).length;
      const latest = list.slice(-10);
      return {
        topic,
        kind: list[0].kind,
        count: list.length,
        correct,
        accuracy: percent(correct, list.length),
        recentAccuracy: percent(latest.filter((a) => a.ok).length, latest.length),
        daysSince: daysBetween(list.at(-1).t, now),
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy || b.count - a.count);
}

/**
 * Accuracy over time, for the chart: one point per day on which questions were answered.
 *   { day, count, accuracy, recent }
 * accuracy is that day's percentage; recent is the percentage over the latest `size`
 * answers up to the end of that day, which is steadier when a day has only a few answers.
 */
export function accuracySeries(answers, size = RECENT) {
  const series = [];
  answers.forEach((answer, i) => {
    const day = localDay(answer.t);
    let point = series.at(-1);
    if (!point || point.day !== day) {
      point = { day, count: 0, right: 0 };
      series.push(point);
    }
    point.count += 1;
    if (answer.ok) point.right += 1;
    const window = answers.slice(Math.max(0, i - size + 1), i + 1);
    point.recent = percent(window.filter((a) => a.ok).length, window.length);
  });
  return series.map(({ day, count, right, recent }) => ({ day, count, accuracy: percent(right, count), recent }));
}

/** Overall figures for the top of the stats screen. */
export function overall(answers) {
  const latest = answers.slice(-RECENT);
  return {
    count: answers.length,
    accuracy: percent(answers.filter((a) => a.ok).length, answers.length),
    recentAccuracy: percent(latest.filter((a) => a.ok).length, latest.length),
  };
}
