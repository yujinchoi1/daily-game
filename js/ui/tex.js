// tex.js: draws maths with KaTeX.
//
// KaTeX is a fairly large library, so it is only downloaded the first time
// some maths needs to be shown, not when the app starts.

// Addresses worked out relative to this file, so they are right wherever the app is hosted.
const KATEX_JS = new URL('../../vendor/katex/katex.min.js', import.meta.url).href;
const KATEX_CSS = new URL('../../vendor/katex/katex.min.css', import.meta.url).href;

let loading = null;   // the promise is kept so KaTeX is only ever loaded once

/** Load KaTeX (once) and return the katex object. */
export function loadKatex() {
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = KATEX_CSS;
    document.head.append(css);

    const script = document.createElement('script');
    script.src = KATEX_JS;
    script.onload = () => resolve(window.katex);
    script.onerror = () => {
      loading = null;   // allow another try later
      reject(new Error('KaTeX could not be loaded.'));
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * Draw LaTeX into an element.
 *   renderTex(node, '\\frac{d}{dx}\\tan(2x)', { display: true })
 * display: true gives the larger, centred style used for a question on its own line.
 * Until KaTeX arrives (or if it fails), the raw LaTeX text is shown instead.
 */
export async function renderTex(target, latex, { display = false } = {}) {
  target.textContent = latex;
  try {
    const katex = await loadKatex();
    katex.render(latex, target, { displayMode: display, throwOnError: false });
  } catch {
    // Keep the plain text fallback.
  }
}
