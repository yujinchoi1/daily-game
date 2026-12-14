// start.js: the first calculus screen. Choose what to practise, then start.

import { el, page } from '../ui/dom.js';
import { chipGroup } from '../ui/chips.js';
import { loadKatex } from '../ui/tex.js';
import { go } from '../router.js';
import { KINDS, LEVELS } from './generator.js';
import { loadCalculus, saveSettings, overall, RECENT } from './progress.js';

const tile = (label, value, detail) => el('div', { class: 'stat' },
  el('span', { class: 'stat-label' }, label),
  el('span', { class: 'stat-value' }, value),
  el('span', { class: 'stat-detail' }, detail),
);

// What each level covers, shown under the chips.
const LEVEL_NOTES = {
  easy: 'Easy: power rule, basic trig, exponentials and logs.',
  medium: 'Medium: chain, product and quotient rules; reverse chain rule; integrals of the form f′(x)/f(x).',
  hard: 'Hard: integration by parts (sometimes twice), substitution, partial fractions, inverse trig.',
};

export function calculusStartScreen({ outlet }) {
  const { settings, answers } = loadCalculus();
  const totals = overall(answers);

  // Start downloading KaTeX now, so the first question appears without a wait.
  loadKatex().catch(() => {});

  const notes = el('p', { class: 'muted small' });
  const startButton = el('button', {
    class: 'btn btn-primary btn-block', type: 'button', onclick: () => go('/calculus/quiz'),
  }, 'Start');
  const hint = el('p', { class: 'muted small', role: 'status' });

  function refresh() {
    saveSettings(settings);
    notes.replaceChildren(...LEVELS.filter((level) => settings.levels.includes(level.id))
      .flatMap((level) => [LEVEL_NOTES[level.id], el('br')]));
    const ready = settings.kinds.length > 0 && settings.levels.length > 0;
    startButton.disabled = !ready;
    hint.textContent = ready ? '' : 'Choose at least one kind of question and one level.';
  }

  const kindChips = chipGroup({
    legend: 'Questions',
    name: 'calc-kind',
    multiple: true,
    options: KINDS.map((kind) => ({ value: kind.id, label: kind.name })),
    value: settings.kinds,
    onChange(kinds) { settings.kinds = kinds; refresh(); },
  });

  const levelChips = chipGroup({
    legend: 'Levels',
    name: 'calc-level',
    multiple: true,
    options: LEVELS.map((level) => ({ value: level.id, label: level.name })),
    value: settings.levels,
    onChange(levels) { settings.levels = levels; refresh(); },
  });

  refresh();

  outlet.append(
    page({
      title: 'Calculus',
      back: { href: '#/', label: 'Home' },
      action: { href: '#/calculus/stats', label: 'Stats' },
    },
      totals.count
        ? el('div', { class: 'stats' },
          tile('Answered', String(totals.count), 'questions so far'),
          tile('Accuracy', `${totals.accuracy}%`, 'all time'),
          tile(`Last ${Math.min(RECENT, totals.count)}`, `${totals.recentAccuracy}%`, 'most recent answers'),
        )
        : null,
      kindChips.element,
      el('div', { class: 'stack' }, levelChips.element, notes),
      el('div', { class: 'stack' }, startButton, hint),
    ),
  );
}
