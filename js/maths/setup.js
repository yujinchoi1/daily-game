// setup.js: the first mental maths screen. Choose mode, difficulty and round length, then start.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { go } from '../router.js';
import {
  MODES, LEVELS, makeQuestion, describeLevel, supportsCustom, cleanRanges,
} from './questions.js';
import { loadMaths, saveSettings, roundsFor, bestScore } from './scores.js';

const MIN_SECONDS = 10;
const MAX_SECONDS = 3600;

export function mathsSetupScreen({ outlet }) {
  const { settings: saved, rounds } = loadMaths();
  // A working copy that changes as the user taps; it is saved when they press Start.
  const settings = { ...saved, custom: cleanRanges(saved.custom) };
  let lengthChoice = [60, 120].includes(settings.seconds) ? String(settings.seconds) : 'custom';

  // Parts of the screen that change as choices are made.
  const levelDetail = el('p', { class: 'muted small' });
  const customBox = el('div', { class: 'range-list' });
  let boxesShown = null;   // which set of custom number boxes is on screen
  const bestLine = el('p', { class: 'muted small', role: 'status' });

  // ----- the three groups of chips -----
  const modeChips = chipGroup({
    legend: 'Mode',
    name: 'maths-mode',
    columns: 2,
    options: MODES.map((mode) => ({ value: mode.id, label: mode.name })),
    value: settings.mode,
    onChange(mode) {
      settings.mode = mode;
      // Percentages and fractions have no custom difficulty.
      if (!supportsCustom(mode) && settings.level === 'custom') {
        settings.level = 'medium';
        levelChips.set('medium');
      }
      levelChips.setDisabled('custom', !supportsCustom(mode));
      refresh();
    },
  });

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
  levelChips.setDisabled('custom', !supportsCustom(settings.mode));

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

  // ----- custom number ranges -----
  /** Two number boxes, "from" and "to", for one entry of settings.custom. */
  function rangeField(label, key) {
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

  function customFields() {
    const mode = settings.mode;
    const fields = [];
    if (['add', 'sub', 'mixed'].includes(mode)) fields.push(rangeField('Adding', 'add'));
    if (['mul', 'div', 'mixed'].includes(mode)) {
      fields.push(rangeField('Multiplying, first', 'mulA'));
      fields.push(rangeField('Multiplying, second', 'mulB'));
    }
    if (mode === 'square') fields.push(rangeField('Number to square', 'square'));
    return fields;
  }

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

  /** Bring the changing parts of the screen up to date with `settings`. */
  function refresh() {
    const example = makeQuestion(settings).text;
    levelDetail.textContent =
      `${describeLevel(settings.mode, settings.level, settings.custom)}. Example: ${example}`;

    // Rebuild the number boxes only when a different set is needed. Rebuilding on
    // every change would throw away the box the user has just moved into.
    const boxesNeeded = settings.level === 'custom' ? settings.mode : 'none';
    if (boxesNeeded !== boxesShown) {
      customBox.replaceChildren(...(settings.level === 'custom' ? customFields() : []));
      boxesShown = boxesNeeded;
    }
    // Show the tidied-up numbers in the boxes that are on screen.
    for (const input of customBox.querySelectorAll('input')) {
      const [, key, end] = input.id.split('-');
      input.value = settings.custom[key][end];
    }

    secondsInput.value = settings.customSeconds;
    secondsRow.hidden = lengthChoice !== 'custom';

    const played = roundsFor(rounds, settings);
    bestLine.textContent = played.length
      ? `Your best at these settings: ${bestScore(played)} (${played.length} ${played.length === 1 ? 'round' : 'rounds'} played).`
      : 'No rounds played at these settings yet.';
  }

  function start() {
    saveSettings(settings);
    go('/maths/play');
  }

  refresh();

  outlet.append(
    page({
      title: 'Mental maths',
      back: { href: '#/', label: 'Home' },
      action: { href: '#/maths/stats', label: 'Stats' },
    },
      modeChips.element,
      el('div', { class: 'stack' }, levelChips.element, levelDetail, customBox),
      el('div', { class: 'stack' }, lengthChips.element, secondsRow),
      el('div', { class: 'stack' },
        el('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: start }, 'Start'),
        bestLine,
      ),
    ),
  );
}
