(function () {
  'use strict';
  const Core = globalThis.ArtworkRegister;
  const $ = id => document.getElementById(id);
  const form = $('artwork-form');
  const storageKey = 'artwork-register-v1';
  let records = [];
  let selectedId = null;
  let storageAvailable = true;
  let storageBlockedByInvalidData = false;
  let storedRaw = null;
  let writing = false;
  let emptyFormState = '';
  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function notice(message, error = false) {
    $('notice').textContent = message;
    $('notice').className = 'notice' + (error ? ' error' : '');
    $('notice').hidden = false;
  }
  function storageNote() {
    const message = storageAvailable ? 'Saved on this browser only. Keep a JSON backup.' : storageBlockedByInvalidData ? 'The existing browser archive could not be read. It has been left untouched. Changes in this session need a JSON backup.' : 'Browser storage is unavailable. Changes remain in this session only. Download a JSON backup before closing.';
    $('storage-note').textContent = message;
    $('storage-note').className = storageAvailable ? '' : 'warning';
  }
  async function persist(next) {
    if (writing) throw new Error('Another change is in progress. Try again in a moment.');
    writing = true;
    form.inert = true;
    try {
      if (storageAvailable) {
        const raw = Core.serializeBackup(next);
        await navigator.locks.request(storageKey, { ifAvailable: true }, lock => {
          if (!lock) throw new Error('Another tab is saving. Wait a moment, then try again.');
          if (localStorage.getItem(storageKey) !== storedRaw) {
            throw new Error('The archive changed in another tab. Nothing was saved. Copy any unsaved details, then reload this tab before trying again.');
          }
          try {
            localStorage.setItem(storageKey, raw);
            storedRaw = raw;
          } catch (_) {
            // Keep edits exportable without overwriting the browser archive.
            storageAvailable = false;
          }
        }).catch(error => {
          if (error.name !== 'SecurityError' && error.name !== 'NotSupportedError') throw error;
          storageAvailable = false;
        });
      }
      records = next;
      storageNote();
      return storageAvailable;
    } finally {
      writing = false;
      form.inert = false;
    }
  }
  function dirty() {
    if (!selectedId) return JSON.stringify([...new FormData(form)]) !== emptyFormState;
    const prior = records.find(r => r.id === selectedId);
    try { return JSON.stringify(prior) !== JSON.stringify(Core.normalizeRecord(Object.fromEntries(new FormData(form)))); }
    catch (_) { return true; }
  }
  function discardAllowed() { return !writing && (!dirty() || window.confirm('Discard the unsaved changes in the editor?')); }
  function resetEditor(focus = false) {
    selectedId = null;
    form.reset();
    form.elements.id.value = Core.nextId(records);
    emptyFormState = JSON.stringify([...new FormData(form)]);
    $('editor-title').textContent = 'New artwork';
    $('edit-badge').textContent = 'DRAFT RECORD';
    $('certificate').disabled = true;
    $('delete').hidden = true;
    $('form-error').hidden = true;
    if (focus) form.elements.title.focus();
  }
  function edit(record) {
    if (!discardAllowed()) return;
    selectedId = record.id;
    for (const [field, value] of Object.entries(record)) if (form.elements.namedItem(field)) form.elements.namedItem(field).value = value === null ? '' : value;
    $('editor-title').textContent = 'Artwork details';
    $('edit-badge').textContent = 'SAVED RECORD';
    $('delete').hidden = false;
    $('certificate').disabled = false;
    $('form-error').hidden = true;
    render();
    form.elements.title.focus();
  }
  function render() {
    $('count').textContent = String(records.length);
    const query = $('search').value.trim().toLowerCase();
    const shown = records.filter(r => [r.id, r.title, r.artist].some(value => value.toLowerCase().includes(query)));
    const list = $('artworks');
    list.replaceChildren();
    if (!shown.length) {
      const empty = node('div', undefined, 'empty');
      empty.append(node('h3', records.length ? 'No matching artworks.' : 'Every archive starts somewhere.'), node('p', records.length ? 'Try another title, artist or artwork ID.' : 'Add your first artwork using the form, or explore with a fictional sample.'));
      if (!records.length) {
        const sample = node('button', 'Load a fictional sample', 'button');
        sample.type = 'button';
        sample.addEventListener('click', async () => {
          if (!discardAllowed()) return;
          const next = [Core.normalizeRecord({ id: 'ART-0001', title: 'Study in Light — sample', artist: 'Example Artist', year: 2026, medium: 'Acrylic on canvas', height: 40, width: 40, unit: 'cm', edition: 'Unique work', notes: 'Fictional sample. Replace with your own artwork.' })];
          try {
            const saved = await persist(next); resetEditor(); render();
            notice('Fictional sample added.' + (saved ? '' : ' Download a JSON backup before closing.'));
          } catch (error) { notice(error.message, true); }
        });
        empty.append(sample);
      }
      list.append(empty);
    }
    for (const record of shown) {
      const card = node('article', undefined, 'artwork-card' + (selectedId === record.id ? ' selected' : ''));
      const details = node('div', undefined, 'card-text');
      details.append(node('span', record.id + ' · ' + record.status.toUpperCase(), 'record-id'), node('h3', record.title), node('p', record.artist + (record.year ? ' · ' + record.year : '')), node('p', Core.dimensionsLabel(record)));
      const button = node('button', 'Edit', 'text-button');
      button.type = 'button'; button.setAttribute('aria-label', 'Edit ' + record.title); button.addEventListener('click', () => edit(record));
      card.append(details, button); list.append(card);
    }
  }
  function download(content, filename, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = node('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function formError(message) { $('form-error').textContent = message; $('form-error').hidden = false; }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const record = Core.normalizeRecord(Object.fromEntries(new FormData(form)));
      if (records.some(r => r.id !== selectedId && r.id.toLowerCase() === record.id.toLowerCase())) throw new Error('That artwork ID already exists. Choose another ID.');
      const next = selectedId ? records.map(r => r.id === selectedId ? record : r) : [...records, record];
      const saved = await persist(Core.validateCollection(next));
      selectedId = record.id;
      $('editor-title').textContent = 'Artwork details'; $('edit-badge').textContent = 'SAVED RECORD'; $('certificate').disabled = false; $('delete').hidden = false; $('form-error').hidden = true;
      render(); notice(record.id + (saved ? ' saved on this browser. Download a backup to keep a separate copy.' : ' added to this session. Download a JSON backup before closing.'));
    } catch (error) { formError(error.message); }
  });
  $('new').addEventListener('click', () => { if (discardAllowed()) { resetEditor(true); render(); } });
  $('search').addEventListener('input', render);
  $('delete').addEventListener('click', async () => {
    if (writing || !selectedId || !window.confirm('Delete ' + selectedId + '? This cannot be undone. Download a JSON backup first if you need a copy.')) return;
    try {
      const saved = await persist(records.filter(r => r.id !== selectedId)); resetEditor(); render();
      notice('Artwork deleted.' + (saved ? '' : ' Download a JSON backup to preserve this session.'));
    } catch (error) { notice(error.message, true); }
  });
  $('backup').addEventListener('click', () => {
    download(Core.serializeBackup(records), 'artwork-register-backup.json', 'application/json');
    notice('Backup download requested for ' + records.length + ' saved artwork(s).' + (dirty() ? ' Unsaved editor changes are excluded; save the artwork first to include them.' : ''));
  });
  $('csv').addEventListener('click', () => {
    download('\uFEFF' + Core.toCSV(records), 'artwork-register.csv', 'text/csv;charset=utf-8');
    notice('CSV download requested. Use JSON backups to restore records.' + (dirty() ? ' Unsaved editor changes are excluded.' : ''));
  });
  $('import-trigger').addEventListener('click', () => $('import').click());
  $('import').addEventListener('change', async event => {
    const file = event.target.files[0];
    try {
      if (!file) return;
      if (file.size > 5000000) throw new Error('Backup is too large. Choose a JSON file smaller than 5 MB.');
      const imported = Core.parseBackup(await file.text());
      const merged = Core.mergeRecords(records, imported);
      const saved = await persist(merged.records);
      if (!selectedId && !dirty()) resetEditor();
      render();
      notice(`${merged.added} artwork(s) imported; ${merged.skipped} identical record(s) skipped.` + (saved ? '' : ' Download a JSON backup before closing.'));
    } catch (error) { notice(error.message, true); }
    finally { event.target.value = ''; }
  });
  function certificate(record) {
    const sheet = $('certificate-sheet'); const content = node('div', undefined, 'certificate');
    content.append(node('p', 'ARTIST RECORD · ' + record.id, 'cert-top'), node('p', 'DRAFT / UNSIGNED', 'cert-draft'), node('h1', 'Certificate of Authenticity'), node('h2', record.title, 'cert-title'));
    const dl = node('dl');
    const values = [['Artist', record.artist], ['Artwork ID', record.id], ['Year', record.year || 'Not recorded'], ['Medium', record.medium], ['Dimensions', Core.dimensionsLabel(record)], ['Original / edition', record.edition || 'Not recorded'], ['Draft prepared', new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })]];
    for (const [label, value] of values) dl.append(node('dt', label), node('dd', String(value)));
    content.append(dl, node('p', 'By signing, the artist attests that the artwork described above is their original work and that the recorded details are accurate. Review all information before signing.', 'cert-statement'), node('p', 'Artist signature ________________________   Date ______________', 'signature'), node('p', 'Unsigned draft. Artwork Register records information supplied by its user and does not independently verify authorship, provenance or ownership. Private studio notes are excluded.', 'cert-footer'));
    sheet.replaceChildren(content); sheet.hidden = false;
  }
  $('certificate').addEventListener('click', () => {
    if (dirty()) { formError('Save your changes before printing a certificate draft.'); return; }
    const record = records.find(r => r.id === selectedId);
    if (!record) return;
    certificate(record); window.print();
  });
  window.addEventListener('afterprint', () => { $('certificate-sheet').hidden = true; });
  window.addEventListener('beforeunload', event => { if (writing || dirty() || (!storageAvailable && records.length)) { event.preventDefault(); event.returnValue = ''; } });
  try {
    storedRaw = localStorage.getItem(storageKey);
    if (storedRaw !== null) {
      try { records = Core.parseBackup(storedRaw); }
      catch (_) { storageBlockedByInvalidData = true; storageAvailable = false; notice('The stored archive could not be read. Existing stored data has been left untouched. Import a known good backup to work in this session.', true); }
    }
    if (typeof navigator.locks?.request !== 'function') storageAvailable = false;
  } catch (_) { storageAvailable = false; }
  storageNote(); resetEditor(); render();
})();
