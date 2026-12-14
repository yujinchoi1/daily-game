// update-precache.js: writes precache-list.js, the list of files the app keeps for offline use.
//
//   npm run precache
//
// Run this after adding, removing or changing any file of the app, before committing.
// It lists every file the app needs and works out VERSION, a short code computed from
// the contents of all of them. Any change to any file gives a new VERSION, which is how
// phones find out that there is an update (see sw.js).
// "npm test" fails with a reminder if this list is out of date.

import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);

// Everything in these places is part of the app ...
const FILES = ['index.html', 'manifest.webmanifest'];
const FOLDERS = ['css', 'js', 'data', 'icons', 'vendor'];
// ... except these, which the app never loads.
const SKIP = [/\.DS_Store$/, /LICENSE$/, /VERSION\.txt$/, /package\.json$/, /\.svg$/];
// (The .svg icons are the drawings the .png icons were made from; icon.svg is added back below
// because index.html uses it for the browser tab.)
const EXTRA = ['icons/icon.svg'];

/** Every file under a folder, as paths like "js/ui/dom.js". */
function walk(folder) {
  const found = [];
  for (const name of readdirSync(new URL(`${folder}/`, ROOT)).sort()) {
    const path = `${folder}/${name}`;
    if (statSync(new URL(path, ROOT)).isDirectory()) found.push(...walk(path));
    else found.push(path);
  }
  return found;
}

/** The list of files and the version code, worked out from what is on disk now. */
export function buildPrecache() {
  const files = [
    ...FILES,
    ...FOLDERS.flatMap(walk).filter((path) => !SKIP.some((pattern) => pattern.test(path))),
    ...EXTRA,
  ].sort();

  const hash = createHash('sha256');
  for (const path of files) {
    hash.update(path);
    hash.update(readFileSync(new URL(path, ROOT)));
  }
  // sw.js itself is part of what defines a version.
  hash.update(readFileSync(new URL('sw.js', ROOT)));

  return { version: hash.digest('hex').slice(0, 10), files };
}

/** The text of precache-list.js for a given list and version. */
export function precacheFileText({ version, files }) {
  // "./" is the address of the app itself (it serves index.html).
  const entries = ['./', ...files].map((path) => `  '${path}',`).join('\n');
  return `// Written by "npm run precache". Do not edit by hand.
// VERSION changes whenever any file of the app changes; PRECACHE is every file kept for offline use.
self.VERSION = '${version}';
self.PRECACHE = [
${entries}
];
`;
}

// Only write the file when run directly (the test imports the functions above instead).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const built = buildPrecache();
  writeFileSync(new URL('precache-list.js', ROOT), precacheFileText(built));
  console.log(`precache-list.js: ${built.files.length + 1} files, version ${built.version}`);
}
