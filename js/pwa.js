// pwa.js: the page's side of "install to home screen" and offline use.
// The other side is sw.js, the service worker.

import { el } from './ui/dom.js';

/** A small bar offering to reload once a new version has been downloaded. */
function showUpdateBar() {
  if (document.querySelector('.update-bar')) return;
  const bar = el('div', { class: 'update-bar', role: 'status' },
    el('span', {}, 'A new version of Daily Game is ready.'),
    el('button', { class: 'btn btn-small btn-primary', type: 'button', onclick: () => location.reload() }, 'Reload'),
    el('button', { class: 'btn btn-small', type: 'button', onclick: () => bar.remove() }, 'Later'),
  );
  document.body.append(bar);
}

export function startPwa() {
  if (!('serviceWorker' in navigator)) return;   // very old browser: the app still works online

  // While developing on your own computer the worker would keep serving saved copies of
  // files you are editing, which is confusing. So it is off there, unless the address
  // ends in "?sw" (used to test offline behaviour).
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (local && !location.search.includes('sw')) return;

  // Was a worker already in charge when the page opened? If so, a change of worker
  // later on means an update has just been installed.
  const hadWorker = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadWorker) showUpdateBar();
  });

  // updateViaCache: 'none' makes the browser check the server for a new worker
  // (and a new precache-list.js) every time, never a stale copy.
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {
    // Registration can fail in private browsing; the app simply stays online-only.
  });

  // Installed on a home screen: ask the browser to treat saved progress as permanent,
  // so it is not cleared when the device runs low on space.
  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installed) navigator.storage?.persist?.();
}
