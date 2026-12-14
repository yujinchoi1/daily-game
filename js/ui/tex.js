// tex.js: draws maths with KaTeX.
//
// KaTeX is a fairly large library, so it is only downloaded the first time
// some maths needs to be shown, not when the app starts.

// Addresses worked out relative to this file, so they are right wherever the app is hosted.
const KATEX_JS = new URL('../../vendor/katex/katex.min.js', import.meta.url).href;
const KATEX_CSS = new URL('../../vendor/katex/katex.min.css', import.meta.url).href;

/** How long to wait for the download before giving up, in milliseconds. */
export const KATEX_TIMEOUT = 8000;

let loading = null;       // the promise is kept so KaTeX is only ever loaded once
let styleAdded = false;

/**
 * Load KaTeX (once) and return the katex object.
 * If the download fails, or takes longer than `timeout`, the promise is rejected
 * and the next call starts a fresh attempt. It can therefore never wait for ever.
 */
export function loadKatex({ timeout = KATEX_TIMEOUT } = {}) {
  if (window.katex) return Promise.resolve(window.katex);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    if (!styleAdded) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = KATEX_CSS;
      document.head.append(css);
      styleAdded = true;
    }

    const script = document.createElement('script');
    script.src = KATEX_JS;

    const giveUp = (reason) => {
      clearTimeout(timer);
      loading = null;       // allow another try later
      script.remove();
      reject(new Error(`KaTeX could not be loaded (${reason}).`));
    };
    // A download can stall without ever failing, for example on a connection that
    // has silently dropped. The timer turns "no answer" into a clear failure.
    const timer = setTimeout(() => giveUp('timed out'), timeout);

    script.onload = () => {
      clearTimeout(timer);
      resolve(window.katex);
    };
    script.onerror = () => giveUp('download failed');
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

/**
 * Draw a sentence that has maths inside it, marked with dollar signs:
 *   renderMixed(node, 'Use the chain rule with $u = 2x$.')
 * The parts between $ signs are drawn by KaTeX; the rest stays ordinary text.
 */
export async function renderMixed(target, text, { fullSize = false } = {}) {
  // fullSize draws fractions and sums at their full height (LaTeX's \displaystyle)
  // while keeping the maths in line with the words.
  const prefix = fullSize ? '\\displaystyle ' : '';
  const parts = text.split('$');
  // Show the plain text straight away, then swap in the drawn maths once KaTeX is ready.
  target.textContent = parts.join('');
  try {
    const katex = await loadKatex();
    target.replaceChildren(...parts.map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const span = document.createElement('span');
      katex.render(prefix + part, span, { throwOnError: false });
      return span;
    }));
  } catch {
    // Keep the plain text fallback.
  }
}
