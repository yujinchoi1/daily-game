// store.js: the only file that reads or writes saved progress.
//
// Progress lives in the browser's localStorage, which keeps small pieces of text
// under a name. Each mode gets one entry, e.g. "dailygame:maths", holding JSON.
// Because every mode goes through this file, backup (export/import) can be done in one place.

const PREFIX = 'dailygame:';
export const APP_ID = 'daily-game';
export const BACKUP_VERSION = 1;

// Entries that describe this device rather than your progress; they are left out of backups.
const DEVICE_ONLY = ['meta'];

/** A stand-in that keeps data in memory only. Used by tests, and when localStorage is blocked. */
export function memoryBackend() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (name) => (map.has(name) ? map.get(name) : null),
    setItem: (name, value) => { map.set(name, String(value)); },
    removeItem: (name) => { map.delete(name); },
  };
}

let backend = null;       // chosen on first use
let persistent = false;   // true when real localStorage is working

function db() {
  if (backend) return backend;
  try {
    // Some private-browsing modes throw here, so test with a real write.
    const real = globalThis.localStorage;
    real.setItem(PREFIX + 'probe', '1');
    real.removeItem(PREFIX + 'probe');
    backend = real;
    persistent = true;
  } catch {
    backend = memoryBackend();
    persistent = false;
  }
  return backend;
}

/** Tests call this to swap in a memoryBackend(). */
export function setBackend(replacement) {
  backend = replacement;
  persistent = false;
}

/** False when progress will be lost on closing the tab (localStorage unavailable). */
export function isPersistent() {
  db();
  return persistent;
}

/** Read one entry. Returns `fallback` if nothing is saved or the saved text is damaged. */
export function load(key, fallback = null) {
  try {
    const text = db().getItem(PREFIX + key);
    return text === null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
}

/** Save one entry. Returns false if the browser refused (for example, storage is full). */
export function save(key, value) {
  try {
    db().setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Names of all saved entries, without the prefix. */
function savedKeys() {
  const store = db();
  const keys = [];
  for (let i = 0; i < store.length; i++) {
    const name = store.key(i);
    if (name && name.startsWith(PREFIX)) keys.push(name.slice(PREFIX.length));
  }
  return keys;
}

/** Collect all progress into one object, ready to be written to a backup file. */
export function exportAll(now = new Date()) {
  const data = {};
  for (const key of savedKeys()) {
    if (!DEVICE_ONLY.includes(key)) data[key] = load(key);
  }
  return { app: APP_ID, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

/**
 * Check that some text really is a Daily Game backup.
 * Returns the backup object, or throws an Error whose message can be shown to the user.
 */
export function parseBackup(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error('This is not a backup file: it could not be read as JSON.');
  }
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

  if (!isObject(backup) || backup.app !== APP_ID || !isObject(backup.data)) {
    throw new Error('This file is not a Daily Game backup.');
  }
  if (typeof backup.version !== 'number' || backup.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of the app. Update the app, then try again.');
  }
  return backup;
}

/** Replace all progress on this device with the contents of a backup (from parseBackup). */
export function importAll(backup) {
  const store = db();
  for (const key of savedKeys()) {
    if (!DEVICE_ONLY.includes(key)) store.removeItem(PREFIX + key);
  }
  for (const [key, value] of Object.entries(backup.data)) {
    if (DEVICE_ONLY.includes(key)) continue;
    if (!save(key, value)) throw new Error('The browser ran out of storage space while importing.');
  }
}
