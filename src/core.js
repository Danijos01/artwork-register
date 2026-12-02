/* Artwork Register — MIT License. See LICENSE. No runtime dependencies. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ArtworkRegister = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = 1;
  const MAX_RECORDS = 250;
  const STATUSES = ['available', 'reserved', 'sold'];
  function fail(message) { throw new Error(message); }
  function text(value, field, max, required = false) {
    if (value === undefined || value === null) value = '';
    if (typeof value !== 'string') fail(`${field} must be text.`);
    const result = value.trim();
    if (required && !result) fail(`${field} is required.`);
    if (result.length > max) fail(`${field} must be ${max} characters or fewer.`);
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(result)) fail(`${field} contains unsupported control characters.`);
    return result;
  }
  function number(value, field, max = 100000) {
    if (value === '' || value === null || value === undefined) return null;
    if (!['number', 'string'].includes(typeof value) || (typeof value === 'string' && !value.trim())) fail(`${field} must be a positive number.`);
    const result = Number(value);
    if (!Number.isFinite(result) || result <= 0 || result > max) fail(`${field} must be greater than 0 and no more than ${max}.`);
    return result;
  }
  function normalizeRecord(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Each artwork must be an object.');
    const id = text(input.id, 'Artwork ID', 64, true);
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id)) fail('Artwork ID must start with a letter or number and use only letters, numbers, dots, underscores or hyphens.');
    const year = number(input.year, 'Year', 9999);
    if (year !== null && !Number.isInteger(year)) fail('Year must be a whole number.');
    const height = number(input.height, 'Height');
    const width = number(input.width, 'Width');
    const depth = number(input.depth, 'Depth');
    if ((height === null) !== (width === null)) fail('Enter both height and width, or leave both empty.');
    if (depth !== null && height === null) fail('Depth requires height and width.');
    const unit = input.unit === undefined ? 'cm' : input.unit;
    if (!['cm', 'in'].includes(unit)) fail('Unit must be cm or in.');
    const status = input.status === undefined ? 'available' : input.status;
    if (!STATUSES.includes(status)) fail('Status must be available, reserved or sold.');
    return {
      id,
      title: text(input.title, 'Title', 200, true),
      artist: text(input.artist, 'Artist', 200, true),
      year,
      medium: text(input.medium, 'Medium / materials', 500, true),
      height, width, depth, unit,
      edition: text(input.edition, 'Original / edition', 100),
      status,
      notes: text(input.notes, 'Notes', 3000)
    };
  }
  const key = record => record.id.toLowerCase();
  function validateCollection(records) {
    if (!Array.isArray(records)) fail('Records must be an array.');
    if (records.length > MAX_RECORDS) fail(`This version supports up to ${MAX_RECORDS} artworks.`);
    const result = records.map(normalizeRecord);
    const ids = new Set();
    for (const record of result) {
      if (ids.has(key(record))) fail(`Duplicate artwork ID: ${record.id}.`);
      ids.add(key(record));
    }
    return result;
  }
  function serializeBackup(records) {
    return JSON.stringify({ format: 'artwork-register', version: VERSION, records: validateCollection(records) }, null, 2);
  }
  function parseBackup(raw) {
    if (typeof raw !== 'string' || raw.length > 5000000) fail('Backup must be JSON text smaller than 5 MB.');
    let data;
    try { data = JSON.parse(raw); } catch (_) { fail('This file is not valid JSON.'); }
    if (!data || data.format !== 'artwork-register' || data.version !== VERSION) fail('Unsupported backup. Choose an Artwork Register version 1 JSON backup.');
    return validateCollection(data.records);
  }
  function mergeRecords(existing, incoming) {
    const current = validateCollection(existing);
    const additions = validateCollection(incoming);
    const byId = new Map(current.map(record => [key(record), record]));
    let added = 0;
    let skipped = 0;
    for (const record of additions) {
      const prior = byId.get(key(record));
      if (prior) {
        if (JSON.stringify(prior) !== JSON.stringify(record)) fail(`Artwork ID ${record.id} already exists with different details. Nothing was imported. Change the conflicting ID in a copy of the backup first.`);
        skipped++;
      } else { byId.set(key(record), record); added++; }
    }
    return { records: validateCollection([...byId.values()]), added, skipped };
  }
  function dimensionsLabel(record) {
    const r = normalizeRecord(record);
    if (r.height === null) return 'Not recorded';
    return [r.height, r.width, ...(r.depth === null ? [] : [r.depth])].join(' × ') + ' ' + r.unit + (r.depth === null ? ' (H × W)' : ' (H × W × D)');
  }
  function csvCell(value) {
    let s = value === null || value === undefined ? '' : String(value);
    // Quoting alone does not prevent spreadsheet formula execution.
    if (/^[\s\uFEFF]*[=+\-@]/u.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function toCSV(records) {
    const columns = ['id', 'title', 'artist', 'year', 'medium', 'height', 'width', 'depth', 'unit', 'edition', 'status', 'notes'];
    return [columns.map(csvCell).join(','), ...validateCollection(records).map(r => columns.map(c => csvCell(r[c])).join(','))].join('\r\n');
  }
  function nextId(records) {
    const ids = new Set(validateCollection(records).map(key));
    let i = 1;
    while (ids.has('art-' + String(i).padStart(4, '0'))) i++;
    return 'ART-' + String(i).padStart(4, '0');
  }
  return Object.freeze({ VERSION, MAX_RECORDS, normalizeRecord, validateCollection, serializeBackup, parseBackup, mergeRecords, dimensionsLabel, toCSV, nextId });
});
