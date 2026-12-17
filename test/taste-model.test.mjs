import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createModel,
  trainModel,
  scoreModel,
  rankByModel,
} from '../js/taste-model.mjs';

test('createModel exposes exactly 385 trainable parameters by default', () => {
  const model = createModel();
  assert.equal(model.weights.length, 384);
  assert.equal(model.weights.length + 1, 385);
  assert.equal(model.bias, 0);
  assert.ok(model.weights.every((value) => value === 0));
});

test('trainModel deterministically separates positive and negative vectors', () => {
  const examples = [
    { vector: [1, 0], label: 1 },
    { vector: [0.9, 0.1], label: 1 },
    { vector: [-1, 0], label: 0 },
    { vector: [-0.9, -0.1], label: 0 },
  ];
  const options = { dimension: 2, epochs: 120, learningRate: 0.4, l2: 0.001 };
  const first = trainModel(examples, options);
  const second = trainModel(examples, options);
  assert.deepEqual(first, second);
  assert.ok(scoreModel(first, [1, 0]) > 0.8);
  assert.ok(scoreModel(first, [-1, 0]) < 0.2);
});

test('trainModel returns finite scores for a one-class data set', () => {
  const positive = trainModel([{ vector: [1, 0], label: 1 }], { dimension: 2 });
  const negative = trainModel([{ vector: [1, 0], label: 0 }], { dimension: 2 });
  assert.ok(Number.isFinite(scoreModel(positive, [1, 0])));
  assert.ok(Number.isFinite(scoreModel(negative, [1, 0])));
  assert.ok(scoreModel(positive, [1, 0]) > 0.5);
  assert.ok(scoreModel(negative, [1, 0]) < 0.5);
});

test('scoreModel rejects malformed vectors without returning NaN', () => {
  const model = createModel(2);
  assert.equal(scoreModel(model, [1]), null);
  assert.equal(scoreModel(model, [1, Number.NaN]), null);
  assert.equal(scoreModel({ weights: [0, Number.POSITIVE_INFINITY], bias: 0 }, [1, 1]), null);
});

test('rankByModel sorts by score, preserves ties, and does not mutate input', () => {
  const model = { weights: [2, 0], bias: 0 };
  const items = [
    { id: 'middle', vector: [0, 1] },
    { id: 'high-a', vector: [1, 0] },
    { id: 'high-b', vector: [1, 0] },
    { id: 'low', vector: [-1, 0] },
  ];
  const snapshot = structuredClone(items);
  const ranked = rankByModel(items, model, (item) => item.vector);
  assert.deepEqual(ranked.map((item) => item.id), ['high-a', 'high-b', 'middle', 'low']);
  assert.deepEqual(items, snapshot);
  assert.notEqual(ranked, items);
});

test('trainModel ignores invalid examples and leaves inputs untouched', () => {
  const examples = [
    { vector: [1, 0], label: 1 },
    { vector: [1], label: 0 },
    { vector: [0, 1], label: 7 },
  ];
  const snapshot = structuredClone(examples);
  const model = trainModel(examples, { dimension: 2 });
  assert.deepEqual(examples, snapshot);
  assert.ok(model.weights.every(Number.isFinite));
  assert.ok(Number.isFinite(model.bias));
});
