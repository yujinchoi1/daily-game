// keypad.js: an on-screen pad of keys, used by mental maths (and later sudoku).
// Using our own pad means the phone's keyboard never slides up over the question.

import { el } from './dom.js';

/**
 * keys:    what to show, in reading order. Each is either a string ('7')
 *          or { key: 'back', label: '⌫', name: 'Delete' } where name is read out by screen readers.
 * onKey:   called with the key each time one is pressed
 * columns: how many keys per row
 */
export function keypad({ keys, onKey, columns = 3, label = 'Number pad' }) {
  const pad = el('div', { class: 'keypad', role: 'group', 'aria-label': label });
  pad.style.setProperty('--columns', columns);

  for (const item of keys) {
    const spec = typeof item === 'string' ? { key: item, label: item } : item;
    const button = el('button', { type: 'button', class: 'key', 'aria-label': spec.name }, spec.label);

    // "pointerdown" fires the moment a finger touches the key. "click" would wait
    // for the finger to lift, which feels slow in a timed game.
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();   // keep focus where it is and avoid selecting text
      onKey(spec.key);
    });
    // A click with detail 0 comes from the keyboard (Tab to the key, then Enter or Space).
    button.addEventListener('click', (event) => {
      if (event.detail === 0) onKey(spec.key);
    });

    pad.append(button);
  }
  return pad;
}
