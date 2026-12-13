// router.js: decides which screen to show, based on the part of the address after "#".
//
// Example addresses:  index.html#/          -> home
//                     index.html#/maths     -> mental maths
//                     index.html#/maths/play?seconds=60
//
// Using "#" means the browser never asks the server for a new page, so the app
// works on GitHub Pages and offline with no extra setup.

/** Split "#/maths/play?seconds=60" into { path: '/maths/play', params: { seconds: '60' } }. */
export function parseHash(hash) {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  return {
    path: path || '/',
    params: Object.fromEntries(new URLSearchParams(query)),
  };
}

/**
 * Start the router.
 * routes: an object like { '/': homeScreen, '/maths': mathsScreen }
 * outlet: the element each screen draws into
 *
 * A screen is a function: screen({ outlet, params, path }).
 * It fills the outlet, and may return a clean-up function (to stop timers,
 * remove key listeners ...) that runs just before the next screen appears.
 */
export function startRouter(routes, outlet) {
  let cleanUp = null;

  function render() {
    const { path, params } = parseHash(location.hash);
    const screen = routes[path] ?? routes['/'];   // unknown address: show home

    if (typeof cleanUp === 'function') cleanUp();
    outlet.replaceChildren();

    // "/maths/stats" -> "maths". css/base.css uses this to pick the accent colour.
    document.documentElement.dataset.mode = path.split('/')[1] || 'home';

    cleanUp = screen({ outlet, params, path });
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', render);
  render();
}

/** Go to another screen from code, e.g. go('/maths/stats'). */
export function go(path) {
  location.hash = '#' + path;
}
