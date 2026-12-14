// start.js: the first vocabulary screen. Shows what is waiting today and starts a session.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { go } from '../router.js';
import { DECKS, CUSTOM_DECK, loadBank } from './decks.js';
import { dayString } from './srs.js';
import {
  loadVocab, saveVocab, counts, nextDueDay, allowMoreToday, NEW_PER_DAY_CHOICES,
} from './progress.js';

/** "tomorrow", or a date like "Fri 18 Dec" */
function dayLabel(day, today) {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const [ty, tm, td] = today.split('-').map(Number);
  const gap = Math.round((date - new Date(ty, tm - 1, td)) / 86400000);
  if (gap === 1) return 'tomorrow';
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

const tile = (label, value, detail) => el('div', { class: 'stat' },
  el('span', { class: 'stat-label' }, label),
  el('span', { class: 'stat-value' }, String(value)),
  el('span', { class: 'stat-detail' }, detail),
);

export function vocabStartScreen({ outlet }) {
  const header = {
    title: 'Vocabulary',
    back: { href: '#/', label: 'Home' },
    action: { href: '#/vocab/stats', label: 'Stats' },
  };
  const body = el('div', { class: 'content' }, el('p', { class: 'muted' }, 'Loading words…'));
  outlet.append(page(header, body));

  let alive = true;   // becomes false if the user leaves before the words have loaded

  loadBank().then((bank) => {
    if (!alive) return;
    const state = loadVocab();
    const words = [...bank, ...state.custom];
    const today = dayString();

    const summary = el('div', { class: 'stack' });

    // ----- choices -----
    const decks = [...DECKS, ...(state.custom.length ? [CUSTOM_DECK] : [])];
    const categoryChips = chipGroup({
      legend: 'Word lists',
      name: 'vocab-category',
      multiple: true,
      columns: 1,
      options: decks.map((deck) => ({
        value: deck.id,
        label: `${deck.name} (${words.filter((w) => w.category === deck.id).length})`,
      })),
      value: state.settings.categories,
      onChange(categories) {
        state.settings.categories = categories;
        saveVocab(state);
        refresh();
      },
    });

    const perDayChips = chipGroup({
      legend: 'New words per day',
      name: 'vocab-per-day',
      options: NEW_PER_DAY_CHOICES.map((n) => ({ value: String(n), label: String(n) })),
      value: String(state.settings.newPerDay),
      onChange(value) {
        state.settings.newPerDay = Number(value);
        saveVocab(state);
        refresh();
      },
    });

    /** Redraw the numbers and the Study button for the current choices. */
    function refresh() {
      const c = counts(state, words, today);
      const waiting = c.due + c.newToday;

      const parts = [
        el('div', { class: 'stats' },
          tile('To review', c.due, 'due today'),
          tile('New', c.newToday, `${c.unseen} not started`),
          tile('Learned', c.learned, `of ${c.total}`),
        ),
      ];

      if (!state.settings.categories.length) {
        parts.push(el('p', { class: 'notice' }, 'Choose at least one word list.'));
      } else if (waiting > 0) {
        parts.push(el('button', {
          class: 'btn btn-primary btn-block', type: 'button', onclick: () => go('/vocab/study'),
        }, `Study ${waiting} ${waiting === 1 ? 'word' : 'words'}`));
      } else {
        const next = nextDueDay(state, words);
        parts.push(el('p', { class: 'notice notice-good' },
          next ? `All done for today. Next review: ${dayLabel(next, today)}.` : 'All done for today.'));
        if (c.unseen > 0) {
          const more = Math.min(5, c.unseen);
          parts.push(el('button', {
            class: 'btn btn-block',
            type: 'button',
            onclick: () => {
              allowMoreToday(state, today, more);
              saveVocab(state);
              go('/vocab/study');
            },
          }, `Learn ${more} more new ${more === 1 ? 'word' : 'words'} today`));
        }
      }
      summary.replaceChildren(...parts);
    }

    refresh();
    body.replaceChildren(
      summary,
      categoryChips.element,
      perDayChips.element,
      el('a', { class: 'btn btn-block', href: '#/vocab/add' }, 'Add your own words'),
    );
  }, () => {
    // Only reached if the word files failed to download.
    if (alive) {
      body.replaceChildren(el('p', { class: 'notice notice-bad' },
        'The word lists could not be loaded. Check your connection and reload the page.'));
    }
  });

  return () => { alive = false; };
}
