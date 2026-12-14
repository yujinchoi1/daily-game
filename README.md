# Daily Game

A personal brain-training web app with four modes: mental maths, vocabulary, calculus and sudoku.
Plain HTML, CSS and JavaScript (ES modules). There is no build step: the files in this folder are the app.

Live site: https://yujinchoi1.github.io/daily-game/

## Run it on your computer

ES modules only load over `http://`, not by double-clicking `index.html`, so start a small local server:

```
npm run serve
```

Then open http://localhost:8000. Stop the server with Ctrl+C.

The offline support (the service worker) is switched off on your own computer, so you always see
your latest edits. To try offline behaviour locally, open http://localhost:8000/?sw instead.

## Install it on your phone or Mac

The app can be installed from the live site and then works without an internet connection.

- **iPhone or iPad:** open the site in Safari, tap the Share button, then **Add to Home Screen**.
- **Mac (Safari):** File menu, then **Add to Dock**. In Chrome: the install icon at the right of the address bar.
- **Android:** open the site in Chrome, menu, then **Install app**.

On an iPhone the installed app keeps its progress separately from Safari. If you have already
played in Safari, use **Backup → Export** there and **Backup → Import** in the installed app.

## Run the tests

```
npm test
```

This runs every file in `tests/` with Node's built-in test runner. Nothing needs installing besides Node itself.

## How the code is organised

| Path | What it does |
|---|---|
| `index.html` | The single page. Loads the styles and `js/main.js`. |
| `manifest.webmanifest` | Name, colours and icons for "Add to Home Screen". |
| `sw.js` | The service worker: saves the app's files on the device so it works offline. |
| `precache-list.js` | The list of files to save and a version code. Written by `npm run precache`. |
| `js/pwa.js` | Starts the service worker and shows "a new version is ready" after an update. |
| `tools/update-precache.js` | Rewrites `precache-list.js`. Not part of the app. |
| `css/base.css` | Colours (light and dark), type and page layout. |
| `css/components.css` | Shared pieces: tiles, buttons, cards, form fields. |
| `js/main.js` | Starting point. Lists every screen. |
| `js/router.js` | Shows the right screen for the address after `#`. |
| `js/store.js` | The only file that reads or writes saved progress. Also export and import. |
| `js/ui/dom.js` | Helper for creating page elements. |
| `js/ui/tex.js` | Draws maths with KaTeX, loaded on first use. |
| `js/ui/chips.js` | A row of choices where one is selected (radio buttons styled as chips). |
| `js/ui/keypad.js` | On-screen number pad, so the phone keyboard never covers the question. |
| `js/ui/linechart.js` | Progress chart drawn as SVG: a dot per result, a line for the rolling average. |
| `js/home/home.js` | Home screen with the four tiles. |
| `js/settings/backup.js` | Backup screen: export and import. |
| `js/maths/questions.js` | Makes mental maths questions for every mode and difficulty, and practice questions from skipped ones. |
| `js/maths/scores.js` | Saved rounds, personal best, rolling average, and the list of skipped questions. |
| `js/maths/setup.js` | Choose mode, difficulty and round length. |
| `js/maths/game.js` | The timed round. |
| `js/maths/stats.js` | Stats screen: best, recent average, chart, tables. |
| `css/maths.css` | Styles used only by mental maths. |
| `data/vocab-general.json`, `data/vocab-business.json` | The word bank: 200 words each. |
| `js/vocab/srs.js` | Generic spaced-repetition scheduler (SM-2). Not tied to vocabulary. |
| `js/vocab/decks.js` | The list of decks, loading them, and checking words you add yourself. |
| `js/vocab/questions.js` | Builds the three question types and picks fair wrong options. |
| `js/vocab/progress.js` | Saved cards, daily new-word limit, the session queue, stats numbers. |
| `js/vocab/start.js` | Vocabulary start screen: what is due, which lists, how many new words. |
| `js/vocab/session.js` | A study session: new words, learn cards, review questions. |
| `js/vocab/add-word.js` | Add and remove your own words. |
| `js/vocab/stats.js` | Stats screen: learned, due, accuracy over time, hardest words. |
| `css/vocab.css` | Styles used only by vocabulary. |
| `js/calculus/expr.js` | Builds maths expressions that can be both displayed (LaTeX) and evaluated (numbers). |
| `js/calculus/generator.js` | Turns a template into a four-option question; list of topics. |
| `js/calculus/templates/` | The question templates, one file per kind and level. `index.js` explains the format. |
| `js/calculus/progress.js` | Saved answers; accuracy by topic and over time. |
| `js/calculus/start.js` | Choose derivatives or integrals, and the levels. |
| `js/calculus/quiz.js` | The questions, with a worked solution after each answer. |
| `js/calculus/stats.js` | Stats screen: accuracy by topic and its trend. |
| `css/calculus.css` | Styles used only by calculus. |
| `tools/preview-calculus.js` | Prints sample questions as text, for checking templates. Not part of the app. |
| `js/ui/fetch-json.js` | Downloads a JSON file with a time limit, so a dropped connection cannot leave a screen loading for ever. |
| `js/ui/reset.js` | The "Reset stats" button with its confirmation, used on every stats screen. |
| `js/sudoku/grid.js` | The basics of a sudoku grid: rows, columns, boxes, which cells see each other. |
| `js/sudoku/solver.js` | Fast trial-and-error solver; proves a puzzle has exactly one solution. |
| `js/sudoku/techniques.js` | The eleven human solving techniques; grades a puzzle by the hardest one it needs. |
| `js/sudoku/generator.js` | Makes a puzzle of a chosen grade. |
| `js/sudoku/hints.js` | The next hint in three levels: where to look, the technique, the answer. |
| `js/sudoku/game.js` | Rules of a game in progress (entries, pencil marks, undo), saved results and stats numbers. |
| `js/sudoku/bank.js` | Deals unplayed puzzles from the ready-made bank; generates one if a grade runs out. |
| `js/sudoku/worker.js` | Runs the generator in the background when it is needed. |
| `js/sudoku/start.js`, `play.js`, `stats.js` | The three sudoku screens. |
| `css/sudoku.css` | Styles used only by sudoku. |
| `data/sudoku-bank.json` | 200 ready-made puzzles per grade. |
| `tools/build-sudoku-bank.js` | Regenerates the bank (takes a few minutes). Not part of the app. |
| `vendor/katex/` | A copy of the KaTeX library, so maths works offline. |
| `icons/` | App icons: the two SVG drawings and the PNG sizes phones ask for. |
| `tests/` | Automated checks for the logic. |

A screen is a function that fills the page and can return a clean-up function. Files that hold logic
(for example `store.js`) never touch the page, which is what lets the tests run them in Node.

## Adding a calculus question

1. Add a template to the right file in `js/calculus/templates/` (the comment at the top of
   `index.js` explains the format; the existing templates are examples).
2. Look at it: `node tools/preview-calculus.js <part of its id> 3`
3. Run `npm test`. Each template is tried 200 times with different random numbers; the test
   checks numerically that the answer is right and that no wrong option is accidentally right.

## Adding another deck

1. Put a JSON file in `data/` with entries shaped like the existing ones
   (`id`, `word`, `pos`, `category`, `definition`, `examples`, `synonyms`). In each example,
   wrap the word in braces: `"She gave a {laconic} reply."`
2. Add one line for it to `DECKS` in `js/vocab/decks.js`. The `category` in the file must match the deck's `id`.

## Your progress

Progress is saved in the browser (localStorage) on each device. It is never uploaded.
Use **Backup** on the home screen to export it to a file, and to import it on another device.

## Publishing

The site is served by GitHub Pages from the `main` branch. After changing anything:

```
npm run precache     # update the offline file list and version code
npm test             # everything should pass (it fails if the step above was forgotten)
git add -A
git commit -m "Describe the change"
git push             # the site updates within a minute or two
```

Devices that have the app installed download the new version in the background the next time
the app is opened, then show a "new version is ready" bar with a Reload button.
