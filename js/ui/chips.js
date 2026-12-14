// chips.js: a row of pill-shaped choices.
// Normally exactly one is selected (radio buttons underneath). With multiple: true,
// any number can be selected (checkboxes underneath). Using real form controls means
// keyboards and screen readers handle them properly; css/components.css makes them look like chips.

import { el } from './dom.js';

/**
 * legend:   the group's heading, e.g. 'Difficulty'
 * name:     a unique name for the group (also used to build each input's id)
 * options:  [{ value: 'easy', label: 'Easy' }, ...]
 * value:    what is selected at the start: one value, or a list when multiple is true
 * onChange: called with the new value (or list of values) when the user changes the selection
 * columns:  optional fixed number of columns; otherwise the chips share one row
 * multiple: allow several chips to be selected at once
 *
 * Returns { element, set(value), setDisabled(optionValue, disabled) }.
 */
export function chipGroup({ legend, name, options, value, onChange, columns, multiple = false }) {
  const inputs = new Map();
  const isSelected = (optionValue, selection) =>
    (multiple ? selection.includes(optionValue) : selection === optionValue);

  /** What is selected right now, read back from the inputs. */
  function current() {
    const chosen = options.map((option) => option.value).filter((v) => inputs.get(v).checked);
    return multiple ? chosen : chosen[0];
  }

  const chips = options.map((option) => {
    const input = el('input', {
      type: multiple ? 'checkbox' : 'radio',
      class: 'visually-hidden',
      name,
      id: `${name}-${option.value}`,
      value: option.value,
      checked: isSelected(option.value, value),
      onchange: () => onChange(current()),
    });
    inputs.set(option.value, input);
    return el('label', { class: 'chip' }, input, el('span', {}, option.label));
  });

  const row = el('div', { class: 'chip-row' }, chips);
  if (columns) row.style.setProperty('--columns', columns);

  return {
    element: el('fieldset', { class: 'chips' }, el('legend', {}, legend), row),
    /** Change the selection from code (does not call onChange). */
    set(newValue) {
      for (const [optionValue, input] of inputs) input.checked = isSelected(optionValue, newValue);
    },
    /** Grey out an option that does not apply at the moment. */
    setDisabled(optionValue, disabled) {
      const input = inputs.get(optionValue);
      if (input) input.disabled = disabled;
    },
  };
}
