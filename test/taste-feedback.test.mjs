import test from 'node:test';
import assert from 'node:assert/strict';

import {
  emptyFeedbackRecord,
  upsertFeedback,
  removeFeedback,
  migrateTasteRecord,
  tasteRecordKey,
} from '../js/taste-feedback.mjs';

const vector = (x = 1) => [x, ...Array(383).fill(0)];

test('upsertFeedback is idempotent for a repeated action', () => {
  const original = emptyFeedbackRecord();
  const example = { id: 'star:one', label: 1, vector: vector(), kind: 'star' };
  const once = upsertFeedback(original, example);
  const twice = upsertFeedback(once, example);
  assert.deepEqual(Object.keys(twice.examples), ['star:one']);
  assert.deepEqual(twice, once);
  assert.deepEqual(original.examples, {});
});

test('upsertFeedback replaces the current label instead of duplicating it', () => {
  const positive = upsertFeedback(emptyFeedbackRecord(), { id: 'entry:one', label: 1, vector: vector(), kind: 'star' });
  const negative = upsertFeedback(positive, { id: 'entry:one', label: 0, vector: vector(), kind: 'dismiss' });
  assert.equal(Object.keys(negative.examples).length, 1);
  assert.equal(negative.examples['entry:one'].label, 0);
  assert.equal(negative.examples['entry:one'].kind, 'dismiss');
});

test('removeFeedback reverses a signal without mutating the record', () => {
  const record = upsertFeedback(emptyFeedbackRecord(), { id: 'entry:one', label: 1, vector: vector(), kind: 'star' });
  const removed = removeFeedback(record, 'entry:one');
  assert.deepEqual(removed.examples, {});
  assert.ok(record.examples['entry:one']);
  assert.deepEqual(removeFeedback(removed, 'missing'), removed);
});

test('migrateTasteRecord turns legacy manual-note vectors into positive examples', () => {
  const legacy = {
    references: { note1: vector(1), note2: vector(2) },
    entries: { entry1: vector(3) },
    profile: vector(1.5),
  };
  const notes = [
    { id: 'note1', text: 'Small local models' },
    { id: 'note2', text: 'Creative coding' },
  ];
  const migrated = migrateTasteRecord(legacy, notes);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.examples['note:note1'].label, 1);
  assert.equal(migrated.examples['note:note1'].kind, 'manual-note');
  assert.deepEqual(migrated.examples['note:note2'].vector, vector(2));
  assert.deepEqual(migrated.entries.entry1, vector(3));
  assert.deepEqual(notes, [
    { id: 'note1', text: 'Small local models' },
    { id: 'note2', text: 'Creative coding' },
  ]);
});

test('migrateTasteRecord safely recovers from a corrupt record', () => {
  for (const corrupt of [null, 'bad', [], { examples: 'bad', entries: 7 }]) {
    const migrated = migrateTasteRecord(corrupt, []);
    assert.equal(migrated.version, 2);
    assert.deepEqual(migrated.examples, {});
    assert.deepEqual(migrated.entries, {});
  }
});

test('migrateTasteRecord rejects v2 records with the wrong embedding dimension', () => {
  const migrated = migrateTasteRecord({
    version: 2,
    examples: { a: { id: 'a', label: 1, vector: [1, 0] } },
    entries: {},
    model: { weights: [0, 0], bias: 0 },
    trainedAt: '2026-12-16T12:00:00Z',
  });
  assert.equal(migrated.model.weights.length, 384);
  assert.deepEqual(migrated.examples, {});
  assert.equal(migrated.trainedAt, null);
});

test('tasteRecordKey isolates archives and lists', () => {
  assert.equal(tasteRecordKey('archive-a', 'Ideas'), 'taste-profile:archive-a:Ideas');
  assert.notEqual(tasteRecordKey('archive-a', 'Ideas'), tasteRecordKey('archive-b', 'Ideas'));
  assert.notEqual(tasteRecordKey('archive-a', 'Ideas'), tasteRecordKey('archive-a', 'Papers'));
});
