// worker.js: runs the puzzle generator away from the page ("web worker"), so the screen
// does not freeze while a hard puzzle is being found. Only used when the ready-made
// bank has run out for a grade, or could not be loaded.
//
// The page sends { grade } and gets back { text } (the puzzle as 81 characters).

import { generate } from './generator.js';
import { gridToText } from './grid.js';

self.onmessage = (event) => {
  const made = generate(event.data.grade);
  self.postMessage({ text: made ? gridToText(made.puzzle) : null });
};
