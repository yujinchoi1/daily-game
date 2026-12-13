// backup.js: the backup screen. Export saves all progress to a file;
// import reads such a file and replaces the progress on this device.

import { el, page } from '../ui/dom.js';
import { exportAll, parseBackup, importAll, load, save } from '../store.js';

// Friendly names for the entries inside a backup.
const LABELS = { maths: 'Mental maths', vocab: 'Vocabulary', calculus: 'Calculus', sudoku: 'Sudoku' };

const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** "Mental maths, Sudoku" for the modes a backup contains. */
function describeContents(data) {
  const names = Object.keys(data).map((key) => LABELS[key] ?? key);
  return names.length ? names.join(', ') : 'no progress yet';
}

/** Hand a file to the user: the share sheet on a phone, a normal download on a computer. */
async function deliverFile(text, filename) {
  const file = new File([text], filename, { type: 'application/json' });
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  if (isTouch && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Daily Game backup' });
    return 'Backup shared. Choose "Save to Files" to keep a copy.';
  }

  // Download by clicking a temporary link that points at the file's contents.
  const url = URL.createObjectURL(file);
  const link = el('a', { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `Saved as ${filename} in your Downloads folder.`;
}

export function backupScreen({ outlet }) {
  // "status" lines announce results; role="status" makes screen readers read them out.
  const exportStatus = el('p', { class: 'notice', role: 'status' });
  const importStatus = el('p', { class: 'notice', role: 'status' });
  const confirmBox = el('div', {});
  const lastExport = el('p', { class: 'muted small' });

  function show(node, message, kind = '') {
    node.className = `notice ${kind}`;
    node.textContent = message;
  }

  function refreshLastExport() {
    const meta = load('meta', {});
    lastExport.textContent = meta.lastExport
      ? `Last export from this device: ${formatDate(meta.lastExport)}.`
      : 'No export made from this device yet.';
  }

  function rememberExport() {
    save('meta', { ...load('meta', {}), lastExport: new Date().toISOString() });
    refreshLastExport();
  }

  // ----- Export -----
  async function exportToFile() {
    const backup = exportAll();
    const filename = `daily-game-backup-${backup.exportedAt.slice(0, 10)}.json`;
    try {
      const message = await deliverFile(JSON.stringify(backup, null, 2), filename);
      rememberExport();
      show(exportStatus, message, 'notice-good');
    } catch (error) {
      // AbortError just means the share sheet was closed without choosing anything.
      if (error.name !== 'AbortError') {
        show(exportStatus, 'Could not create the file. Try "Copy as text" instead.', 'notice-bad');
      }
    }
  }

  async function exportToClipboard() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(exportAll()));
      rememberExport();
      show(exportStatus, 'Backup copied. Paste it into a note or message to keep it.', 'notice-good');
    } catch {
      show(exportStatus, 'The browser did not allow copying. Use "Export backup" instead.', 'notice-bad');
    }
  }

  // ----- Import -----
  // Step 1: read and check the backup, then ask before replacing anything.
  function offerImport(text) {
    confirmBox.replaceChildren();
    let backup;
    try {
      backup = parseBackup(text);
    } catch (error) {
      show(importStatus, error.message, 'notice-bad');
      return;
    }
    show(importStatus, '');

    confirmBox.append(
      el('div', { class: 'notice notice-bad' },
        el('p', {}, `Backup from ${formatDate(backup.exportedAt)}. Contains: ${describeContents(backup.data)}.`),
        el('p', {}, 'Importing replaces all progress saved on this device.'),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn btn-danger', type: 'button', onclick: () => doImport(backup) },
            'Replace my progress'),
          el('button', { class: 'btn', type: 'button', onclick: () => confirmBox.replaceChildren() },
            'Cancel'),
        ),
      ),
    );
  }

  // Step 2: the user confirmed.
  function doImport(backup) {
    confirmBox.replaceChildren();
    try {
      importAll(backup);
      show(importStatus, 'Progress imported.', 'notice-good');
    } catch (error) {
      show(importStatus, error.message, 'notice-bad');
    }
  }

  const fileInput = el('input', {
    type: 'file',
    id: 'backup-file',
    class: 'visually-hidden',
    accept: '.json,application/json',
    onchange: async () => {
      const file = fileInput.files[0];
      if (file) offerImport(await file.text());
      fileInput.value = '';   // so choosing the same file again still triggers "change"
    },
  });

  const pasteBox = el('textarea', {
    id: 'backup-paste',
    placeholder: 'Paste backup text here',
    'aria-label': 'Backup text',
  });

  refreshLastExport();

  outlet.append(
    page({ title: 'Backup', back: { href: '#/', label: 'Home' } },
      el('section', { class: 'card' },
        el('h2', {}, 'Export'),
        el('p', { class: 'muted' },
          'Saves all your progress as one file. Keep it as a backup, or import it on your other device to move your progress there.'),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn btn-primary', type: 'button', onclick: exportToFile }, 'Export backup'),
          el('button', { class: 'btn', type: 'button', onclick: exportToClipboard }, 'Copy as text'),
        ),
        lastExport,
        exportStatus,
      ),

      el('section', { class: 'card' },
        el('h2', {}, 'Import'),
        el('p', { class: 'muted' },
          'Replaces the progress on this device with the contents of a backup. You will be asked to confirm first.'),
        el('div', { class: 'btn-row' },
          // A <label> for the hidden file input: clicking it opens the file picker.
          el('label', { class: 'btn', for: 'backup-file' }, 'Choose backup file'),
          fileInput,
        ),
        el('details', {},
          el('summary', {}, 'Or paste backup text'),
          el('div', { class: 'field' },
            pasteBox,
            el('div', { class: 'btn-row' },
              el('button', { class: 'btn', type: 'button', onclick: () => offerImport(pasteBox.value) },
                'Read pasted text'),
            ),
          ),
        ),
        confirmBox,
        importStatus,
      ),
    ),
  );
}
