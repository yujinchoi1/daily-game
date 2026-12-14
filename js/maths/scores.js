// scores.js: saved mental maths rounds, and the numbers worked out from them
// (personal best, rolling average ...). No page code, so the tests can run it.
//
// What is saved under "maths":
//   {
//     settings: { modes, level, seconds, customSeconds, custom },   the last settings used
//     rounds:   [{ t, modes, level, seconds, ranges, score, skips }]   every finished round, oldest first
//     skipped:  { 'mul:12,19': { mode, parts, count, right, last } }   every question ever skipped
//   }
// "t" is the date and time as text, e.g. "2026-12-14T09:30:00.000Z".
// "ranges" holds the custom number ranges that were used (null for Easy, Medium, Hard).
// "skips" is how many questions were skipped in that round.
// In "skipped", each entry is one question: "count" is how often it was skipped, "right" how
// often it has been answered correctly since first being skipped, "last" when it was last skipped.
// Only the mode and numbers are saved; the wording and answer are rebuilt when needed.

import { load, save } from '../store.js';
import {
  PRESETS, FOUR_OPERATIONS, cleanModes, cleanRanges, relevantRanges, modesText, levelName, rangesText,
  buildQuestion, questionKey, isValidQuestion,
} from './questions.js';

/** The rolling average looks at this many rounds. */
export const WINDOW = 5;

export const DEFAULT_SETTINGS = {
  modes: ['add'],
  level: 'medium',
  seconds: 60,
  customSeconds: 180,   // remembered for the "Custom" round length
  custom: { ...PRESETS.medium, preset: 'medium' },
};

// ---------- reading and writing ----------

// The first version of the app saved a single "mode" (including a "mixed" mode) instead of
// a list of modes. These two helpers bring anything saved back then into today's shape.
const modesFromOld = (item) =>
  (item.mode === 'mixed' ? FOUR_OPERATIONS : cleanModes(item.modes ?? [item.mode]));

function upgradeSettings(saved = {}) {
  const { mode, ...rest } = saved;
  const settings = { ...DEFAULT_SETTINGS, ...rest };
  // An empty list is allowed (nothing ticked yet); only fill in when there is no list at all.
  settings.modes = (saved.modes || mode) ? modesFromOld(saved) : DEFAULT_SETTINGS.modes;
  settings.custom = cleanRanges(settings.custom);
  return settings;
}

function upgradeRound(round) {
  const { mode, ...rest } = round;
  // Rounds played before the Skip button existed have no skips.
  return { ...rest, modes: modesFromOld(round), ranges: round.ranges ?? null, skips: round.skips ?? 0 };
}

/** Keep only well-formed entries of the saved skipped-question list. */
function upgradeSkipped(saved) {
  const skipped = {};
  for (const entry of Object.values(saved ?? {})) {
    if (!entry || !isValidQuestion(entry.mode, entry.parts)) continue;
    skipped[questionKey(entry.mode, entry.parts)] = {
      mode: entry.mode,
      parts: entry.parts,
      count: entry.count ?? 1,
      right: entry.right ?? 0,
      last: entry.last ?? null,
    };
  }
  return skipped;
}

export function loadMaths() {
  const saved = load('maths', {}) ?? {};
  return {
    settings: upgradeSettings(saved.settings),
    rounds: Array.isArray(saved.rounds) ? saved.rounds.map(upgradeRound) : [],
    skipped: upgradeSkipped(saved.skipped),
  };
}

export function saveSettings(settings) {
  save('maths', { ...loadMaths(), settings });
}

/**
 * The part of the settings that decides which rounds can be compared:
 * the exact set of modes, the difficulty, the round length and, for Custom, the ranges in use.
 */
export function groupOf(settings) {
  const modes = cleanModes(settings.modes);
  return {
    modes,
    level: settings.level,
    seconds: settings.seconds,
    ranges: relevantRanges(modes, settings.level, settings.custom),
  };
}

/** Add a finished round and save it. Returns the round as stored. */
export function addRound(settings, score, skips = 0, now = new Date()) {
  const data = loadMaths();
  const round = { t: now.toISOString(), ...groupOf(settings), score, skips };
  data.rounds.push(round);
  save('maths', data);
  return round;
}

/** Delete every saved round and the list of skipped questions. The settings are kept. */
export function clearRounds() {
  save('maths', { ...loadMaths(), rounds: [], skipped: {} });
}

// ---------- skipped questions ----------

/**
 * Update the list of skipped questions after a round.
 *   skippedNow: the questions skipped in the round (each has mode and parts)
 *   solvedNow:  the questions answered correctly in the round
 * A skipped question is added, or its count goes up. A correct answer to a question
 * that is already on the list counts towards its "right" total.
 */
export function recordSkipProgress(skippedNow, solvedNow, now = new Date()) {
  const data = loadMaths();
  for (const { mode, parts } of skippedNow) {
    const key = questionKey(mode, parts);
    data.skipped[key] ??= { mode, parts, count: 0, right: 0, last: null };
    data.skipped[key].count += 1;
    data.skipped[key].last = now.toISOString();
  }
  for (const { mode, parts } of solvedNow) {
    const entry = data.skipped[questionKey(mode, parts)];
    if (entry) entry.right += 1;
  }
  save('maths', data);
}

/**
 * The skipped questions as a list, most-skipped first (ties: most recently skipped first).
 * Each: { key, mode, parts, text, answer, note, count, right, last }
 */
export function skipList(skipped) {
  return Object.entries(skipped)
    .map(([key, entry]) => ({ key, ...buildQuestion(entry.mode, entry.parts), ...entry }))
    .sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1));
}

/**
 * The skipped questions as input for a practice round: [{ mode, parts, weight }].
 * A question skipped more often than it has since been answered gets a bigger weight,
 * so it comes up more; one that has been answered as often as skipped still appears now and then.
 */
export function practicePool(skipped) {
  return Object.values(skipped).map(({ mode, parts, count, right }) => ({
    mode, parts, weight: 1 + 2 * Math.max(0, count - right),
  }));
}

// ---------- grouping ----------

/**
 * A piece of text that is identical for rounds that can be compared and different otherwise.
 * Works on rounds and on the result of groupOf().
 */
export function groupKey({ modes, level, seconds, ranges }) {
  const custom = PRESETS[level] ? '' : JSON.stringify(ranges);
  return [cleanModes(modes).join('+'), level, seconds, custom].join('|');
}

export const roundsFor = (rounds, group) => {
  const key = groupKey(group);
  return rounds.filter((round) => groupKey(round) === key);
};

/** A group in words, e.g. "Addition + Subtraction · Medium · 60 s". */
export function groupText(group) {
  const level = PRESETS[group.level]
    ? levelName(group.level)
    : `Custom (${rangesText(group.ranges)})`;
  //   is a space that never wraps, so "120 s" stays on one line.
  return `${modesText(group.modes)} · ${level} · ${group.seconds} s`;
}

// ---------- working things out ----------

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
 * Skips in a list of rounds: the average per round over the latest `size` rounds,
 * and the total over all of them.
 */
export function skipStats(rounds, size = WINDOW) {
  const skips = rounds.map((round) => round.skips ?? 0);
  if (!skips.length) return { recent: null, total: 0 };
  return { recent: mean(skips.slice(-size)), total: skips.reduce((sum, n) => sum + n, 0) };
}

/**
 * How a new score compares with earlier rounds in the same group.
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
 * One summary line per group that has been played, most recent first.
 * Each line: { key, modes, level, seconds, ranges, count, best, recent, lastPlayed }
 */
export function summarise(rounds) {
  const groups = new Map();
  for (const round of rounds) {
    const key = groupKey(round);
    if (!groups.has(key)) {
      const { modes, level, seconds, ranges } = round;
      groups.set(key, { key, modes, level, seconds, ranges, scores: [] });
    }
    const group = groups.get(key);
    group.scores.push(round.score);
    group.lastPlayed = round.t;
  }
  return [...groups.values()]
    .map(({ scores, ...group }) => ({
      ...group,
      count: scores.length,
      best: Math.max(...scores),
      recent: recentTrend(scores).recent,
    }))
    .sort((a, b) => (a.lastPlayed < b.lastPlayed ? 1 : -1));
}
