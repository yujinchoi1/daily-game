// dom.js: small helpers for building the page without a framework.

/**
 * Create an element in one line.
 *   el('button', { class: 'btn', onclick: save }, 'Save')
 * - "class" sets the CSS class
 * - keys starting with "on" add an event listener
 * - everything else is set as a property if the element has one, otherwise as an attribute
 * - children can be elements, strings, arrays, or null/false (which are skipped)
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') {
      node.className = value;
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key in node) {
      node[key] = value;
    } else {
      node.setAttribute(key, value === true ? '' : value);
    }
  }

  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}

/**
 * The standard screen layout: a top bar and a content column.
 *   page({ title: 'Backup', back: { href: '#/', label: 'Home' } }, ...children)
 * "action" is an optional link shown on the right, e.g. { href: '#/maths/stats', label: 'Stats' }.
 */
export function page({ title, back, action }, ...children) {
  return el('div', { class: 'page' },
    el('header', { class: 'topbar' },
      back
        ? el('a', { class: 'topbar-link topbar-start', href: back.href }, `‹ ${back.label}`)
        : el('span'),
      el('h1', {}, title),
      action
        ? el('a', { class: 'topbar-link topbar-end', href: action.href }, action.label)
        : el('span'),
    ),
    el('main', { class: 'content' }, ...children),
  );
}
