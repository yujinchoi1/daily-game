// bank.js: deals puzzles from the ready-made bank in data/sudoku-bank.json,
// never one you have already played. If a grade runs out (or the file cannot be loaded),
// a new puzzle is generated on the spot instead, in a background worker so the page stays responsive.

import { GRADES } from './techniques.js';
import { fetchJson } from '../ui/fetch-json.js';

let bank = null;   // loaded once, then reused

/** Download the bank (once). Returns { easy: [...], medium: [...], ... } of 81-character puzzles. */
export async function loadBank() {
  if (bank) return bank;
  // fetchJson gives up after a few seconds; nextPuzzle() then generates a puzzle instead.
  bank = await fetchJson(new URL('../../data/sudoku-bank.json', import.meta.url), { timeout: 6000 });
  return bank;
}

/**
 * A short id for a puzzle, worked out from its digits (the "FNV-1a" hash).
 * Saving ids rather than whole puzzles keeps the list of played puzzles small.
 */
export function puzzleId(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/** The puzzles of a grade that have not been played yet. */
export function unplayed(puzzles, played) {
  const seen = new Set(played);
  return puzzles.filter((text) => !seen.has(puzzleId(text)));
}

/** Choose an unplayed puzzle at random. Returns { text, id } or null if none are left. */
export function pickPuzzle(puzzles, played, random = Math.random) {
  const fresh = unplayed(puzzles, played);
  if (!fresh.length) return null;
  const text = fresh[Math.floor(random() * fresh.length)];
  return { text, id: puzzleId(text) };
}

/** For each grade, how many bank puzzles are left: { easy: 187, ... } */
export function remaining(bankData, played) {
  return Object.fromEntries(GRADES.map((grade) => [grade, unplayed(bankData[grade] ?? [], played).length]));
}

/**
 * Generate a fresh puzzle in a background worker.
 * Returns a promise for { text, id }.
 */
export function generateInBackground(grade) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      worker.terminate();
      if (event.data.text) resolve({ text: event.data.text, id: puzzleId(event.data.text) });
      else reject(new Error('No puzzle could be generated'));
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error('The puzzle generator could not start'));
    };
    worker.postMessage({ grade });
  });
}

/**
 * Get the next puzzle for a grade: from the bank if possible, otherwise newly generated.
 * Returns a promise for { text, id, fromBank }.
 */
export async function nextPuzzle(grade, played) {
  try {
    const data = await loadBank();
    const picked = pickPuzzle(data[grade] ?? [], played);
    if (picked) return { ...picked, fromBank: true };
  } catch {
    // No bank: fall through to generating one.
  }
  return { ...(await generateInBackground(grade)), fromBank: false };
}
