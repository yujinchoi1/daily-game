// add-word.js: add your own words, and remove them again.

import { el, page } from '../ui/dom.js';
import { PARTS_OF_SPEECH, buildCustomWord, loadBank } from './decks.js';
import { loadVocab, saveVocab, removeCustomWord } from './progress.js';
import { splitExample } from './questions.js';

export function vocabAddScreen({ outlet }) {
  const state = loadVocab();
  let bankIds = [];   // ids of the built-in words, so the same word is not added twice
  loadBank().then((bank) => { bankIds = bank.map((word) => word.id); }, () => {});

  const status = el('p', { class: 'notice', role: 'status' });
  const list = el('div', { class: 'stack' });

  // ----- the form -----
  const field = (id, label, control, hint = null) => el('div', { class: 'field' },
    el('label', { for: id }, label),
    control,
    hint ? el('span', { class: 'muted small' }, hint) : null,
  );
  const textInput = (id, extra = {}) => el('input', { type: 'text', id, autocomplete: 'off', ...extra });

  const wordInput = textInput('add-word', { autocapitalize: 'none' });
  const posSelect = el('select', { id: 'add-pos' },
    PARTS_OF_SPEECH.map((pos) => el('option', { value: pos }, pos)));
  const definitionInput = textInput('add-definition');
  const example1Input = textInput('add-example1');
  const example2Input = textInput('add-example2');
  const synonymsInput = textInput('add-synonyms', { autocapitalize: 'none' });

  function submit(event) {
    event.preventDefault();   // stop the browser reloading the page, which is what forms do by default
    const taken = [...bankIds, ...state.custom.map((word) => word.id)];
    const { entry, error } = buildCustomWord({
      word: wordInput.value,
      pos: posSelect.value,
      definition: definitionInput.value,
      example1: example1Input.value,
      example2: example2Input.value,
      synonyms: synonymsInput.value,
    }, taken);

    if (error) {
      status.className = 'notice notice-bad';
      status.textContent = error;
      return;
    }

    state.custom.push(entry);
    // Make sure the "My words" list is switched on, so the new word gets studied.
    if (!state.settings.categories.includes('custom')) state.settings.categories.push('custom');
    saveVocab(state);

    status.className = 'notice notice-good';
    status.textContent = `"${entry.word}" added. It will come up as a new word.`;
    form.reset();
    wordInput.focus();
    renderList();
  }

  const form = el('form', { class: 'card', onsubmit: submit },
    el('h2', {}, 'New word'),
    field('add-word', 'Word or phrase', wordInput),
    field('add-pos', 'Part of speech', posSelect),
    field('add-definition', 'Definition', definitionInput, 'Short and in your own words.'),
    field('add-example1', 'Example sentence (optional)', example1Input,
      'Must contain the word. It is used for fill-the-gap questions.'),
    field('add-example2', 'Second example (optional)', example2Input),
    field('add-synonyms', 'Similar words (optional)', synonymsInput, 'Separate with commas.'),
    el('button', { class: 'btn btn-primary', type: 'submit' }, 'Add word'),
    status,
  );

  // ----- the words added so far -----
  function renderList() {
    if (!state.custom.length) {
      list.replaceChildren();
      return;
    }
    list.replaceChildren(
      el('h2', { class: 'section-title' }, `My words (${state.custom.length})`),
      ...state.custom.map((word) => el('div', { class: 'card card-row' },
        el('div', { class: 'stack-tight' },
          el('p', {}, el('strong', {}, word.word), el('span', { class: 'word-pos' }, ` ${word.pos}`)),
          el('p', { class: 'muted small' }, word.definition),
          word.examples.map((example) => {
            const { before, marked, after } = splitExample(example);
            return el('p', { class: 'small' }, before, el('strong', {}, marked), after);
          }),
        ),
        el('button', {
          class: 'btn btn-small',
          type: 'button',
          'aria-label': `Remove ${word.word}`,
          onclick: (event) => {
            // First tap asks, second tap removes: a simple guard against slips.
            const button = event.currentTarget;
            if (button.dataset.armed) {
              removeCustomWord(state, word.id);
              saveVocab(state);
              renderList();
            } else {
              button.dataset.armed = 'yes';
              button.textContent = 'Really remove?';
              button.classList.add('btn-danger');
            }
          },
        }, 'Remove'),
      )),
    );
  }

  renderList();
  outlet.append(page({ title: 'My words', back: { href: '#/vocab', label: 'Vocabulary' } }, form, list));
}
