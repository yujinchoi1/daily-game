// scores.js: saved mental maths rounds, and the numbers worked out from them
// (personal best, rolling average ...). No page code, so the tests can run it.
//
// What is saved under "maths":
//   {
//     settings: { mode, level, seconds, customSeconds, custom },   the last settings used
//     rounds:   [{ t, mode, level, seconds, score }]  every finished round, oldest first
//   }
// "t" is the date and time as text, e.g. "2026-12-14T09:30:00.000Z".

import { load, save } from '../store.js';
import { PRESETS } from './questions.js';

/** The rolling average looks at this many rounds. */
export const WINDOW = 5;

export const DEFAULT_SETTINGS = {
  mode: 'add',
  level: 'medium',
  seconds: 60,
  customSeconds: 180,   // remembered for the "Custom" round length
  custom: PRESETS.medium,
};

export function loadMaths() {
  const saved = load('maths', {}) ?? {};
  return {
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    rounds: Array.isArray(saved.rounds) ? saved.rounds : [],
  };
}

export function saveSettings(settings) {
  save('maths', { ...loadMaths(), settings });
}

/** Add a finished round and save it. Returns the round as stored. */
export function addRound({ mode, level, seconds, score }, now = new Date()) {
  const data = loadMaths();
  const round = { t: now.toISOString(), mode, level, seconds, score };
  data.rounds.push(round);
  save('maths', data);
  return round;
}

// ---------- working things out ----------

/** Rounds are only comparable when mode, difficulty and length all match. */
export const sameSettings = (a, b) =>
  a.mode === b.mode && a.level === b.level && a.seconds === b.seconds;

export const roundsFor = (rounds, settings) => rounds.filter((round) => sameSettings(round, settings));

const mean = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

/** Highest score, or null if there are no rounds. */
export function bestScore(rounds) {
  return rounds.length ? Math.max(...rounds.map((round) => round.score)) : null;
}

/**
 * For each round, the average of it and the rounds just before it (up to `size` in total).
 *   rollingAverage([10, 20, 30], 2)  ->  [10, 15, 25]
 */
export function rollingAverage(scores, size = WINDOW) {
  return scores.map((_, i) => mean(scores.slice(Math.max(0, i - size + 1), i + 1)));
}

/**
 * Average of the latest `size` rounds, and how it compares with the `size` rounds before those.
 * Returns { recent, change }. change is null until there are earlier rounds to compare with.
 */
export function recentTrend(scores, size = WINDOW) {
  if (!scores.length) return { recent: null, change: null };
  const recent = mean(scores.slice(-size));
  const earlier = scores.slice(-2 * size, -size);
  return { recent, change: earlier.length ? recent - mean(earlier) : null };
}

/**
 * How a new score compares with earlier rounds at the same settings.
 *   kind: 'first'  no earlier rounds
 *         'best'   beats the previous best
 *         'equal'  matches the previous best
 *         'below'  lower than the previous best
 */
export function judgeScore(earlierRounds, score) {
  const previousBest = bestScore(earlierRounds);
  let kind = 'below';
  if (previousBest === null) kind = 'first';
  else if (score > previousBest) kind = 'best';
  else if (score === previousBest) kind = 'equal';
  return { kind, previousBest };
}

/**
 * One summary line per combination of settings that has been played, most recent first.
 * Each line: { mode, level, seconds, count, best, recent, lastPlayed }
 */
export function summarise(rounds) {
  const groups = [];
  for (const round of rounds) {
    let group = groups.find((g) => sameSettings(g, round));
    if (!group) {
      group = { mode: round.mode, level: round.level, seconds: round.seconds, scores: [] };
      groups.push(group);
    }
    group.scores.push(round.score);
    group.lastPlayed = round.t;
  }
  return groups
    .map(({ scores, ...group }) => ({
      ...group,
      count: scores.length,
      best: Math.max(...scores),
      recent: recentTrend(scores).recent,
    }))
    .sort((a, b) => (a.lastPlayed < b.lastPlayed ? 1 : -1));
}
