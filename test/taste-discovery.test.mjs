import test from 'node:test';
import assert from 'node:assert/strict';

import { buildDiscoveryRequest, shouldRunDiscovery } from '../js/taste-discovery.mjs';

const definition = {
  query: 'new small AI models with code and weights',
  include: ['github.com', 'huggingface.co'],
  exclude: ['spam.example'],
  since: '2026-12-01T00:00:00.000Z',
};

test('buildDiscoveryRequest grounds discovery in the list topic and public positive examples', () => {
  const request = buildDiscoveryRequest(definition, [
    { label: 1, publicText: 'A tiny multimodal model — https://example.com/tiny', url: 'https://example.com/tiny' },
  ], ['https://example.com/already'], new Date('2026-12-16T12:00:00Z'));
  assert.equal(request.query, definition.query);
  assert.deepEqual(request.includeDomains, definition.include);
  assert.deepEqual(request.excludeDomains, definition.exclude);
  assert.equal(request.startPublishedDate, definition.since);
  assert.match(request.objective, /A tiny multimodal model/);
  assert.match(request.objective, /novel/i);
  assert.deepEqual(request.contents, { text: { maxCharacters: 1200 } });
});

test('discovery excludes negative examples and private manual-note text', () => {
  const request = buildDiscoveryRequest(definition, [
    { label: 0, publicText: 'Do not send this negative', text: 'private negative' },
    { label: 1, kind: 'manual-note', text: 'my private health research note' },
    { label: 1, publicText: 'Public liked source', url: 'https://public.example/source', text: 'private annotation' },
  ], [], new Date('2026-12-16T12:00:00Z'));
  assert.match(request.objective, /Public liked source/);
  assert.doesNotMatch(request.objective, /negative|health|private annotation/i);
});

test('discovery objective is bounded and does not serialize the seen URL history', () => {
  const positives = Array.from({ length: 20 }, (_, index) => ({
    label: 1,
    publicText: `Public source ${index} ${'x'.repeat(500)}`,
    url: `https://example.com/source-${index}`,
  }));
  const request = buildDiscoveryRequest(definition, positives, ['https://secret.example/history'], new Date('2026-12-16T12:00:00Z'));
  assert.ok(request.objective.length <= 2000);
  assert.doesNotMatch(request.objective, /secret\.example/);
  assert.equal((request.objective.match(/Public source/g) || []).length, 5);
});

test('buildDiscoveryRequest skips when there is no safe positive metadata', () => {
  assert.equal(buildDiscoveryRequest(definition, [], [], new Date()), null);
  assert.equal(buildDiscoveryRequest(definition, [{ label: 1, text: 'private only' }], [], new Date()), null);
  assert.equal(buildDiscoveryRequest(definition, [{ label: 1, publicText: 'private title without a public link', url: '' }], [], new Date()), null);
});

test('shouldRunDiscovery throttles automatic searches for 24 hours', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  assert.equal(shouldRunDiscovery(null, now, false), true);
  assert.equal(shouldRunDiscovery({ ranAt: '2026-12-16T00:01:00Z' }, now, false), false);
  assert.equal(shouldRunDiscovery({ ranAt: '2026-12-15T11:59:00Z' }, now, false), true);
  assert.equal(shouldRunDiscovery({ ranAt: '2026-12-16T11:59:00Z' }, now, true), true);
});

test('discovery checkpoint values remain independent per stored record', () => {
  const first = { discovery: { ranAt: '2026-12-16T10:00:00Z' } };
  const second = { discovery: null };
  const now = new Date('2026-12-16T12:00:00Z');
  assert.equal(shouldRunDiscovery(first.discovery, now, false), false);
  assert.equal(shouldRunDiscovery(second.discovery, now, false), true);
  assert.equal(second.discovery, null);
});
