const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../personal-data.js');

test('starts with one personal practice and no shared members', () => {
  const s = store.createEmptyState();
  assert.equal(s.version, 1);
  assert.equal(s.sutras.length, 1);
  assert.equal(s.sutras[0].name, '准提咒');
  assert.deepEqual(s.entries, []);
  assert.equal(Object.hasOwn(s, 'members'), false);
});

test('adds a positive integer batch without mutating the old state', () => {
  const before = store.createEmptyState();
  const after = store.addEntry(before, { date: '2026-12-22', sutraId: 'sutra-1', count: 12, createdAt: '2026-12-22T10:00:00.000Z' });
  assert.equal(before.entries.length, 0);
  assert.equal(after.entries.length, 1);
  assert.equal(after.entries[0].count, 12);
  assert.equal(after.entries[0].date, '2026-12-22');
});

test('rejects invalid count, date, and unknown sutra', () => {
  const s = store.createEmptyState();
  assert.throws(() => store.addEntry(s, { date: '2026-12-22', sutraId: 'sutra-1', count: 0 }), /count/);
  assert.throws(() => store.addEntry(s, { date: 'yesterday', sutraId: 'sutra-1', count: 1 }), /date/);
  assert.throws(() => store.addEntry(s, { date: '2026-12-22', sutraId: 'missing', count: 1 }), /sutra/);
});

test('export and import preserve personal entries and sutra settings', () => {
  const s = store.createEmptyState();
  const one = store.addEntry(s, { date: '2026-12-22', sutraId: 'sutra-1', count: 108, createdAt: '2026-12-22T10:00:00.000Z' });
  const data = JSON.parse(store.exportJSON(one, '2026-12-22T11:00:00.000Z'));
  assert.equal(data.schema, 'cundhi-personal');
  assert.equal(data.exported_at, '2026-12-22T11:00:00.000Z');
  assert.deepEqual(store.importJSON(JSON.stringify(data)), one);
});

test('refuses malformed backup without returning partial data', () => {
  assert.throws(() => store.importJSON('{bad json'), /JSON/);
  assert.throws(() => store.importJSON(JSON.stringify({ schema: 'other', version: 1 })), /format/);
});

test('CSV export quotes fields and contains every entry', () => {
  const s = store.createEmptyState();
  const withSutra = { ...s, sutras: [{ id: 's1', name: '普门品,观音', target: 1, isPrimary: true }] };
  const data = store.addEntry(withSutra, { date: '2026-12-22', sutraId: 's1', count: 3, createdAt: '2026-12-22T11:00:00.000Z' });
  const csv = store.exportCSV(data);
  assert.match(csv, /date,sutra,count,created_at/);
  assert.match(csv, /"普门品,观音",3/);
});
