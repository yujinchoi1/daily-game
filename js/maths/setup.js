// setup.js: the first mental maths screen. Choose modes, difficulty and round length, then start.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { go } from '../router.js';
import {
  MODES, LEVELS, FOUR_OPERATIONS, makeQuestionOf, cleanRanges, relevantRanges,
} from './questions.js';
import { loadMaths, saveSettings, roundsFor, bestScore, groupOf } from './scores.js';

const MIN_SECONDS = 10;
const MAX_SECONDS = 3600;

// Labels for the custom number boxes, by the key they edit in settings.custom.
const RANGE_LABELS = {
  add: 'Adding',
  mulA: 'Multiplying, first',
  mulB: 'Multiplying, second',
  square: 'Number to square',
};

export function mathsSetupScreen({ outlet }) {
  const { settings, rounds, skipped } = loadMaths();
  const skipCount = Object.keys(skipped).length;   // different questions skipped so far
  let lengthChoice = [60, 120].includes(settings.seconds) ? String(settings.seconds) : 'custom';
  let boxesShown = null;   // which set of custom controls is on screen

  // Parts of the screen that change as choices are made.
  const examples = el('p', { class: 'muted small' });
  const customBox = el('div', { class: 'range-list' });
  const bestLine = el('p', { class: 'muted small', role: 'status' });
  const startButton = el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: start }, 'Start');

  // ----- modes: any number can be selected -----
  const modeChips = chipGroup({
    legend: 'Modes (choose one or more)',
    name: 'maths-mode',
    columns: 2,
    multiple: true,
    options: MODES.map((mode) => ({ value: mode.id, label: mode.name })),
    value: settings.modes,
    onChange(modes) {
      settings.modes = modes;
      refresh();
    },
  });

  const fourButton = el('button', {
    class: 'link-button',
    type: 'button',
    onclick: () => {
      settings.modes = [...FOUR_OPERATIONS];
      modeChips.set(settings.modes);
      refresh();
    },
  }, 'Select all four operations');

  // ----- difficulty -----
  const levelChips = chipGroup({
    legend: 'Difficulty',
    name: 'maths-level',
    options: LEVELS.map((level) => ({ value: level.id, label: level.name })),
    value: settings.level,
    onChange(level) {
      settings.level = level;
      refresh();
    },
  });

  // ----- round length -----
  const lengthChips = chipGroup({
    legend: 'Round length',
    name: 'maths-length',
    options: [
      { value: '60', label: '60 s' },
      { value: '120', label: '120 s' },
      { value: 'custom', label: 'Custom' },
    ],
    value: lengthChoice,
    onChange(choice) {
      lengthChoice = choice;
      settings.seconds = choice === 'custom' ? settings.customSeconds : Number(choice);
      refresh();
    },
  });

  const secondsInput = el('input', {
    type: 'number',
    inputMode: 'numeric',
    id: 'maths-seconds',
    min: MIN_SECONDS,
    max: MAX_SECONDS,
    value: settings.customSeconds,
    onchange: (event) => {
      const typed = Math.round(Number(event.target.value)) || settings.customSeconds;
      settings.customSeconds = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, typed));
      settings.seconds = settings.customSeconds;
      refresh();
    },
  });
  const secondsRow = el('div', { class: 'range-field' },
    el('label', { class: 'range-label', for: 'maths-seconds' }, 'Seconds'), secondsInput);

  // ----- custom difficulty: number boxes for the ranges the chosen modes use -----
  /** Two number boxes, "from" and "to", for one entry of settings.custom. */
  function rangeField(key) {
    const label = RANGE_LABELS[key];
    const box = (end) => el('input', {
      type: 'number',
      inputMode: 'numeric',
      id: `maths-${key}-${end}`,
      'aria-label': `${label}, ${end === 'min' ? 'from' : 'to'}`,
      value: settings.custom[key][end],
      onchange: (event) => {
        settings.custom[key][end] = event.target.value;
        settings.custom = cleanRanges(settings.custom);   // repair anything odd that was typed
        refresh();
      },
    });
    return el('div', { class: 'range-field' },
      el('span', { class: 'range-label' }, label),
      box('min'), el('span', { class: 'muted' }, 'to'), box('max'),
    );
  }

  /** Percentages and fractions have no ranges of their own; under Custom they use a preset. */
  function presetChooser() {
    return chipGroup({
      legend: 'Percentages and fractions use',
      name: 'maths-preset',
      options: LEVELS.filter((level) => level.id !== 'custom').map((level) => ({ value: level.id, label: level.name })),
      value: settings.custom.preset,
      onChange(preset) {
        settings.custom.preset = preset;
        refresh();
      },
    }).element;
  }

  function customControls(keys) {
    return keys.map((key) => (key === 'preset' ? presetChooser() : rangeField(key)));
  }

  /** Bring the changing parts of the screen up to date with `settings`, and remember them. */
  function refresh() {
    saveSettings(settings);   // so the selection is remembered even without starting a round
    const hasModes = settings.modes.length > 0;

    // One example question per selected mode shows what the difficulty means.
    examples.textContent = hasModes
      ? `For example: ${settings.modes.map((mode) => makeQuestionOf(mode, settings).text).join('   ·   ')}`
      : '';

    // Rebuild the custom controls only when a different set is needed. Rebuilding on
    // every change would throw away the box the user has just moved into.
    const keys = Object.keys(relevantRanges(settings.modes, settings.level, settings.custom) ?? {});
    if (keys.join() !== boxesShown) {
      customBox.replaceChildren(...customControls(keys));
      boxesShown = keys.join();
    }
    // Show the tidied-up numbers in the boxes that are on screen.
    for (const input of customBox.querySelectorAll('input[type="number"]')) {
      const [, key, end] = input.id.split('-');
      input.value = settings.custom[key][end];
    }

    secondsInput.value = settings.customSeconds;
    secondsRow.hidden = lengthChoice !== 'custom';

    startButton.disabled = !hasModes;
    if (!hasModes) {
      bestLine.textContent = 'Choose at least one mode to start.';
    } else {
      const played = roundsFor(rounds, groupOf(settings));
      bestLine.textContent = played.length
        ? `Your best at these settings: ${bestScore(played)} (${played.length} ${played.length === 1 ? 'round' : 'rounds'} played).`
        : 'No rounds played at these exact settings yet.';
    }
  }

  function start() {
    if (!settings.modes.length) return;
    saveSettings(settings);
    go('/maths/play');
  }

  // ----- practising skipped questions -----
  // A practice round ignores the modes and difficulty above: it asks the questions you
  // have skipped before, mixed with similar ones. It does use the round length.
  function startPractice() {
    saveSettings(settings);
    go('/maths/play?practice=1');
  }
  const practiceButton = el('button', {
    class: 'btn btn-block', type: 'button', disabled: skipCount === 0, onclick: startPractice,
  }, 'Practise my skips');
  const practiceNote = el('p', { class: 'muted small' }, skipCount
    ? `A round made from the ${skipCount} ${skipCount === 1 ? 'question' : 'questions'} you have skipped, mixed with similar ones. `
      + 'It uses the round length above and is not added to your scores.'
    : 'Questions you skip during a round are remembered. Once you have skipped some, you can practise them here.');

  refresh();

  outlet.append(
    page({
      title: 'Mental maths',
      back: { href: '#/', label: 'Home' },
      action: { href: '#/maths/stats', label: 'Stats' },
    },
      el('div', { class: 'stack' }, modeChips.element, fourButton),
      el('div', { class: 'stack' }, levelChips.element, examples, customBox),
      el('div', { class: 'stack' }, lengthChips.element, secondsRow),
      el('div', { class: 'stack' }, startButton, bestLine),
      el('div', { class: 'stack' }, practiceButton, practiceNote),
    ),
  );
}
