// chips.js: a row of pill-shaped choices where exactly one is selected.
// Underneath they are ordinary radio buttons, so keyboards and screen readers
// handle them properly; css/components.css makes them look like chips.

import { el } from './dom.js';

/**
 * legend:   the group's heading, e.g. 'Difficulty'
 * name:     a unique name for the group (also used to build each input's id)
 * options:  [{ value: 'easy', label: 'Easy' }, ...]
 * value:    the option selected at the start
 * onChange: called with the new value when the user picks another option
 * columns:  optional fixed number of columns; otherwise the chips share one row
 *
 * Returns { element, set(value), setDisabled(value, disabled) }.
 */
export function chipGroup({ legend, name, options, value, onChange, columns }) {
  const inputs = new Map();

  const chips = options.map((option) => {
    const input = el('input', {
      type: 'radio',
      class: 'visually-hidden',
      name,
      id: `${name}-${option.value}`,
      value: option.value,
      checked: option.value === value,
      onchange: () => onChange(option.value),
    });
    inputs.set(option.value, input);
    return el('label', { class: 'chip' }, input, el('span', {}, option.label));
  });

  const row = el('div', { class: 'chip-row' }, chips);
  if (columns) row.style.setProperty('--columns', columns);

  return {
    element: el('fieldset', { class: 'chips' }, el('legend', {}, legend), row),
    /** Select an option from code (does not call onChange). */
    set(newValue) {
      const input = inputs.get(newValue);
      if (input) input.checked = true;
    },
    /** Grey out an option that does not apply at the moment. */
    setDisabled(optionValue, disabled) {
      const input = inputs.get(optionValue);
      if (input) input.disabled = disabled;
    },
  };
}
