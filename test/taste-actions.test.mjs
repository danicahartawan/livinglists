import test from 'node:test';
import assert from 'node:assert/strict';

import { actionFeedback, scoreTaste, rankWithTaste } from '../js/taste-actions.mjs';

const entry = { id: 'A', title: 'Tiny local models', link: 'https://example.com/a' };

test('adding a URL and starring are positive signals while opening is neutral', () => {
  assert.deepEqual(actionFeedback('add-url', entry), {
    mode: 'upsert', exampleId: 'add-url:entry:A', label: 1, kind: 'added-url',
  });
  assert.deepEqual(actionFeedback('star', entry, true), {
    mode: 'upsert', exampleId: 'star:entry:A', label: 1, kind: 'star',
  });
  assert.deepEqual(actionFeedback('open', entry), { mode: 'none' });
});

test('dismissing is negative and reversing star or dismiss removes the signal', () => {
  assert.deepEqual(actionFeedback('dismiss', entry, true), {
    mode: 'upsert', exampleId: 'dismiss:entry:A', label: 0, kind: 'dismiss',
  });
  assert.deepEqual(actionFeedback('dismiss', entry, false), { mode: 'remove', exampleId: 'dismiss:entry:A' });
  assert.deepEqual(actionFeedback('star', entry, false), { mode: 'remove', exampleId: 'star:entry:A' });
});

test('negative-only feedback ranks items unlike dismissed examples', () => {
  const record = { examples: { no: { label: 0, vector: [1, 0] } }, model: { weights: [0, 0], bias: 0 } };
  assert.ok(scoreTaste(record, [-1, 0]) > scoreTaste(record, [1, 0]));
});

test('cold start scores similarity to positive examples before both labels exist', () => {
  const record = {
    examples: {
      one: { label: 1, vector: [1, 0] },
      two: { label: 1, vector: [0.8, 0.2] },
    },
    model: { weights: [0, 0], bias: 0 },
  };
  assert.ok(scoreTaste(record, [1, 0]) > scoreTaste(record, [-1, 0]));
});

test('scoreTaste uses the classifier once positive and negative labels exist', () => {
  const record = {
    examples: {
      yes: { label: 1, vector: [1, 0] },
      no: { label: 0, vector: [-1, 0] },
    },
    model: { weights: [4, 0], bias: 0 },
  };
  assert.ok(scoreTaste(record, [1, 0]) > 0.9);
  assert.ok(scoreTaste(record, [-1, 0]) < 0.1);
});

test('rankWithTaste preserves stable ties and leaves the source array unchanged', () => {
  const record = {
    examples: { yes: { label: 1, vector: [1, 0] } },
    model: { weights: [0, 0], bias: 0 },
  };
  const items = [
    { id: 'low', vector: [-1, 0] },
    { id: 'high-a', vector: [1, 0] },
    { id: 'high-b', vector: [1, 0] },
  ];
  const ranked = rankWithTaste(items, record, (item) => item.vector);
  assert.deepEqual(ranked.map((item) => item.id), ['high-a', 'high-b', 'low']);
  assert.deepEqual(items.map((item) => item.id), ['low', 'high-a', 'high-b']);
});
