import test from 'node:test';
import assert from 'node:assert/strict';

import { tasteStatus, resetTasteRecord } from '../js/taste-actions.mjs';

test('taste status reports exactly 385 parameters and the example count', () => {
  const status = tasteStatus({
    examples: { a: { label: 1 }, b: { label: 0 } },
    model: { weights: Array(384).fill(0), bias: 0 },
    trainedAt: '2026-12-16T12:00:00Z',
  });
  assert.equal(status.parameterCount, 385);
  assert.equal(status.exampleCount, 2);
  assert.equal(status.label, 'Personalized');
});

test('taste status does not claim personalization before training succeeds', () => {
  const status = tasteStatus({
    examples: { a: { label: 1 } },
    model: { weights: Array(384).fill(0), bias: 0 },
    trainedAt: null,
  });
  assert.equal(status.label, 'Learning');
  assert.equal(status.exampleCount, 1);
});

test('taste status represents unavailable model storage honestly', () => {
  const status = tasteStatus(null, new Error('IndexedDB unavailable'));
  assert.equal(status.label, 'Unavailable');
  assert.match(status.detail, /IndexedDB unavailable/);
});

test('resetTasteRecord removes examples, learned weights, and discovery checkpoint', () => {
  const original = {
    examples: { a: { label: 1, vector: [1, 0] } },
    entries: { entry: [1, 0] },
    model: { weights: [4, 2], bias: 1 },
    trainedAt: '2026-12-16T12:00:00Z',
    discovery: { ranAt: '2026-12-16T12:00:00Z' },
  };
  const reset = resetTasteRecord(original, 2);
  assert.deepEqual(reset.examples, {});
  assert.deepEqual(reset.entries, {});
  assert.deepEqual(reset.model, { weights: [0, 0], bias: 0 });
  assert.equal(reset.trainedAt, null);
  assert.equal(reset.discovery, null);
  assert.ok(original.examples.a);
});
