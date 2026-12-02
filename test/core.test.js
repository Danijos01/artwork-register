const { test } = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../src/core.js');
const sample = overrides => ({ id: 'DL-0001', title: 'Quiet / Still', artist: 'Example Artist', year: '2026', medium: 'Mixed media on canvas', height: '40', width: '40', unit: 'cm', edition: 'Unique work', status: 'available', notes: 'Studio only', ...overrides });

test('normalizes optional fields, decimal dimensions and Unicode metadata', () => {
  const value = Core.normalizeRecord(sample({ title: '  Estudio — 東京  ', height: '12.5', year: '' }));
  assert.equal(value.title, 'Estudio — 東京'); assert.equal(value.height, 12.5); assert.equal(value.year, null); assert.equal(value.depth, null);
});
test('rejects invalid required fields, IDs, dates, objects and dimensions', () => {
  const bad = [{ title: '' }, { artist: {} }, { medium: '' }, { id: 'bad id' }, { year: 2026.5 }, { year: true }, { width: -1 }, { height: Infinity }, { height: false }, { width: '' }, { status: 'unknown' }, { unit: 'mm' }, { notes: 'a'.repeat(3001) }];
  for (const overrides of bad) assert.throws(() => Core.normalizeRecord(sample(overrides)), Error, JSON.stringify(overrides));
});
test('accepts absent dimensions, requires height and width when depth supplied', () => {
  assert.equal(Core.dimensionsLabel(sample({ height: '', width: '' })), 'Not recorded');
  assert.throws(() => Core.normalizeRecord(sample({ height: '', width: '', depth: '5' })), /Depth requires/);
  assert.equal(Core.dimensionsLabel(sample({ depth: 2 })), '40 × 40 × 2 cm (H × W × D)');
});
test('IDs are unique without regard to capitalization', () => {
  assert.throws(() => Core.validateCollection([sample(), sample({ id: 'dl-0001' })]), /Duplicate/);
});
test('JSON backup round trip preserves every normalized field', () => {
  const records = [sample({ notes: 'Line 1\nLine 2, "quote" / 中文' })];
  assert.deepEqual(Core.parseBackup(Core.serializeBackup(records)), records.map(Core.normalizeRecord));
});
test('rejects unsupported formats, versions, broken JSON and oversized input', () => {
  for (const raw of ['{', 'null', '{}', '{"format":"artwork-register","version":2,"records":[]}', 'x'.repeat(5000001)]) assert.throws(() => Core.parseBackup(raw));
});
test('enforces record limits', () => {
  assert.throws(() => Core.validateCollection(Array.from({ length: Core.MAX_RECORDS + 1 }, (_, n) => sample({ id: 'A' + n }))), /up to/);
});
test('unknown imported properties cannot enter normalized records', () => {
  const record = Core.normalizeRecord(JSON.parse(JSON.stringify(sample()) .replace('"id":', '"__proto__":{"polluted":true},"id":')));
  assert.equal(Object.hasOwn(record, '__proto__'), false); assert.equal({}.polluted, undefined);
});
test('merge imports new records and skips identical records', () => {
  const merged = Core.mergeRecords([sample()], [sample(), sample({ id: 'DL-0002' })]);
  assert.equal(merged.added, 1); assert.equal(merged.skipped, 1); assert.equal(merged.records.length, 2);
});
test('a conflicting backup is rejected atomically without modifying existing records', () => {
  const existing = [sample()]; const snapshot = JSON.stringify(existing);
  assert.throws(() => Core.mergeRecords(existing, [sample({ id: 'DL-0002' }), sample({ title: 'Different title' })]), /Nothing was imported/);
  assert.equal(JSON.stringify(existing), snapshot);
});
test('CSV escapes commas, quotes and line breaks', () => {
  const csv = Core.toCSV([sample({ title: 'A, "B"', notes: 'One\nTwo' })]);
  assert.ok(csv.includes('"A, ""B"""')); assert.ok(csv.includes('"One\nTwo"'));
});
test('CSV neutralizes formula prefixes, including leading whitespace', () => {
  for (const title of ['=1+1', '+1+1', '-1+1', '@SUM(A1)', '  =HYPERLINK("x")', '\uFEFF=1+1']) {
    const csv = Core.toCSV([sample({ title })]); assert.ok(csv.includes('"\''), title);
  }
});
test('generated IDs skip existing IDs regardless of case', () => {
  assert.equal(Core.nextId([sample({ id: 'art-0001' }), sample({ id: 'ART-0003' })]), 'ART-0002');
});
test('HTML-like text remains literal data in backups', () => {
  const title = '<img src=x onerror=alert(1)>';
  assert.equal(Core.parseBackup(Core.serializeBackup([sample({ title })]))[0].title, title);
});
