// fetch-json.js: downloads a JSON file, with a time limit.
//
// A plain fetch() can wait for ever on a connection that has silently dropped, which
// would leave a screen stuck on "Loading…". This version gives up after a few seconds
// and throws an error instead, so the screen can say what happened.

/** Download and parse a JSON file. Throws if it fails or takes longer than `timeout` ms. */
export async function fetchJson(url, { timeout = 8000 } = {}) {
  // An AbortController is the standard way to cancel a fetch that is under way.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Could not load ${url} (status ${response.status})`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
