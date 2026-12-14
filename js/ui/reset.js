// reset.js: the "Reset stats" button shown at the bottom of each stats screen.
// It asks before deleting anything: the first tap only reveals the warning.

import { el } from './dom.js';

/**
 * what:    what will be deleted, e.g. 'every saved round'
 * keeps:   a sentence saying what is NOT deleted, e.g. 'Your settings stay.'
 * onReset: called once the user has confirmed
 * Returns the element to put on the page.
 */
export function resetSection({ what, keeps, onReset }) {
  const box = el('div', { class: 'stack' });

  function showButton() {
    box.replaceChildren(
      el('button', { class: 'btn btn-block', type: 'button', onclick: showWarning }, 'Reset stats'),
    );
  }

  function showWarning() {
    const cancel = el('button', { class: 'btn', type: 'button', onclick: showButton }, 'Cancel');
    box.replaceChildren(
      el('div', { class: 'notice notice-bad' },
        el('p', {}, `This deletes ${what} from this device. ${keeps}`),
        el('p', {}, 'It cannot be undone. Export a backup first (Home, then Backup) if you might want them back.'),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn btn-danger', type: 'button', onclick: onReset }, 'Delete'),
          cancel,
        ),
      ),
    );
    cancel.focus();   // so pressing Enter by reflex cancels rather than deletes
    box.scrollIntoView({ block: 'nearest' });
  }

  showButton();
  return box;
}
