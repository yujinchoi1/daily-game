// srs.js: a generic spaced-repetition engine (the SM-2 method, with Anki's handling of lapses).
//
// It knows nothing about vocabulary. It only answers one question: given a card's
// history and how well it was just answered, when should it be shown again?
// Any deck (words, formulas, capitals ...) can use it.
//
// A card is a small object:
//   { reps, interval, ease, due, lapses }
//   reps:     correct answers in a row since it was last forgotten
//   interval: days between the last review and the next
//   ease:     how fast the interval grows (starts at 2.5, never below 1.3)
//   due:      the day it should next be shown, as text like "2026-12-15"
//   lapses:   how many times it was forgotten after having been learned
//
// Days are plain text in the form YYYY-MM-DD, which sorts correctly as text.

/** Answer quality on SM-2's 0 to 5 scale. Below 3 counts as forgotten. */
export const GRADE = { again: 1, hard: 3, good: 4, easy: 5 };

const START_EASE = 2.5;
const MIN_EASE = 1.3;

// ---------- days ----------

/** Today's date (or any Date) as "YYYY-MM-DD" in local time. */
export function dayString(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** addDays("2026-12-30", 3) -> "2027-01-02" */
export function addDays(day, count) {
  const [year, month, date] = day.split('-').map(Number);
  return dayString(new Date(year, month - 1, date + count));
}

// ---------- cards ----------

/** A card that has just been shown for the first time: it comes back later the same day. */
export function learnCard(today) {
  return { reps: 0, interval: 0, ease: START_EASE, due: today, lapses: 0 };
}

/** A card the learner already knew: skip the early steps and start with a longer gap. */
export function knownCard(today, days = 4) {
  return { reps: 1, interval: days, ease: START_EASE, due: addDays(today, days), lapses: 0 };
}

export const isDue = (card, today) => card.due <= today;

/**
 * Work out a card's next state after an answer. Returns a new card; the old one is not changed.
 *
 * Forgotten (quality below 3): the streak resets and the card is due again today.
 * Remembered: the gap grows 1 day -> 6 days -> previous gap x ease, and the ease
 * moves up or down a little depending on how hard the answer felt.
 */
export function review(card, quality, today) {
  if (quality < 3) {
    const wasLearned = card.reps > 0;
    return {
      ...card,
      reps: 0,
      interval: 0,
      due: today,
      // Like Anki: forgetting a learned card makes it grow more slowly from now on.
      ease: wasLearned ? Math.max(MIN_EASE, round2(card.ease - 0.2)) : card.ease,
      lapses: card.lapses + (wasLearned ? 1 : 0),
    };
  }

  let interval;
  if (card.reps === 0) interval = 1;
  else if (card.reps === 1) interval = 6;
  else interval = Math.max(1, Math.round(card.interval * card.ease));

  // SM-2's formula: easy (5) adds 0.1, good (4) leaves it, hard (3) subtracts 0.14.
  const change = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);

  return {
    ...card,
    reps: card.reps + 1,
    interval,
    due: addDays(today, interval),
    ease: Math.max(MIN_EASE, round2(card.ease + change)),
  };
}

const round2 = (n) => Math.round(n * 100) / 100;
