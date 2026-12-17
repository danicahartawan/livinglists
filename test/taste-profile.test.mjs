import test from 'node:test';
import assert from 'node:assert/strict';

import {
  urlsIn,
  averageNormalized,
  cosine,
  rankByTaste,
} from '../js/taste-profile.mjs';

test('urlsIn extracts distinct web URLs without trailing punctuation', () => {
  assert.deepEqual(
    urlsIn('Try https://example.com/a, then https://example.com/a and http://other.test/x.'),
    ['https://example.com/a', 'http://other.test/x'],
  );
});

test('urlsIn preserves balanced closing parentheses inside a URL', () => {
  assert.deepEqual(
    urlsIn('See https://en.wikipedia.org/wiki/Function_(mathematics).'),
    ['https://en.wikipedia.org/wiki/Function_(mathematics)'],
  );
});

test('averageNormalized returns a unit-length mean vector', () => {
  const result = averageNormalized([[1, 0], [0, 1]]);
  assert.ok(Math.abs(result[0] - Math.SQRT1_2) < 1e-10);
  assert.ok(Math.abs(result[1] - Math.SQRT1_2) < 1e-10);
});

test('vector helpers reject malformed dimensions without producing NaN', () => {
  assert.deepEqual(averageNormalized([[1, 0], [1]]), [1, 0]);
  assert.equal(cosine([1, 0], [1]), null);
  assert.equal(cosine([0, 0], [1, 0]), null);
});

test('rankByTaste puts the closest item first and preserves ties', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const vectors = { a: [0, 1], b: [1, 0], c: [1, 0] };
  assert.deepEqual(
    rankByTaste(items, [1, 0], (item) => vectors[item.id]).map((item) => item.id),
    ['b', 'c', 'a'],
  );
});

test('rankByTaste leaves input order alone when no profile is available', () => {
  const items = [{ id: 'one' }, { id: 'two' }];
  assert.deepEqual(rankByTaste(items, null, () => null), items);
});

test('timeline personalization never changes the date-group boundary', () => {
  const groups = [
    [{ id: 'day-one-low', vector: [-1, 0] }, { id: 'day-one-high', vector: [1, 0] }],
    [{ id: 'day-two', vector: [0, 1] }],
  ];
  const rankedGroups = groups.map((items) => rankByTaste(items, [1, 0], (item) => item.vector));
  assert.deepEqual(rankedGroups.map((items) => items.map((item) => item.id)), [
    ['day-one-high', 'day-one-low'],
    ['day-two'],
  ]);
});
