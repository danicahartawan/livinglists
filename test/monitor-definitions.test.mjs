import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { MONITOR_DEFINITIONS } from '../server/monitor-definitions.mjs';
import { monitorUpdates } from '../scripts/apply-monitor-config.mjs';

test('media coverage prioritizes substantive third-party coverage every six hours', () => {
  const monitor = MONITOR_DEFINITIONS.mediaCoverage;

  assert.equal(monitor.trigger.period, '6h');
  assert.equal(monitor.search.numResults, 50);
  assert.deepEqual(monitor.search.excludeDomains, ['exa.ai']);
  assert.match(monitor.search.query, /independent reporting/i);
  assert.match(monitor.search.query, /central subject/i);
  assert.match(monitor.search.query, /substantive/i);
});

test('customer stories prioritizes demonstrated implementations each day', () => {
  const monitor = MONITOR_DEFINITIONS.customerStories;

  assert.equal(monitor.trigger.period, '1d');
  assert.equal(monitor.search.numResults, 25);
  assert.match(monitor.search.query, /actually uses Exa/i);
  assert.match(monitor.search.query, /implementation evidence/i);
});

test('both monitors return structured, evidence-oriented run summaries', () => {
  for (const monitor of Object.values(MONITOR_DEFINITIONS)) {
    assert.equal(monitor.outputSchema.type, 'object');
    assert.deepEqual(Object.keys(monitor.outputSchema.properties), [
      'summary', 'topStory', 'topStoryUrl', 'sentiment', 'mentionType', 'notableQuote',
    ]);
    assert.equal(monitor.search.contents.highlights, true);
    assert.equal(monitor.metadata.configVersion, 3);
  }
});

test('live updates target the existing monitor ids without replacing webhooks', () => {
  const updates = monitorUpdates();

  assert.deepEqual(updates.map((update) => update.id), [
    'monitor_201m9bn61je01nzs2jeekzz6vfh1v',
    'monitor_201m9bn628e01cqpqs23q4wz3dx0z',
  ]);
  for (const update of updates) {
    assert.equal('webhook' in update.body, false);
    assert.ok(update.body.search);
    assert.ok(update.body.outputSchema);
    assert.ok(update.body.metadata);
  }
});

test('list synchronization checkpoints runs and paginates until caught up', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const syncList = source.slice(source.indexOf('async function syncList'), source.indexOf('/* The strip above'));

  assert.match(syncList, /monitor-run:/);
  assert.match(syncList, /nextCursor/);
  assert.match(syncList, /limit=10/);
  assert.doesNotMatch(syncList, /\/runs\?limit=1(?:[&`])/);
});

test('browser defaults match the production monitor policies', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const definitions = source.slice(source.indexOf('const LIST_DEFS'), source.indexOf('const listDef'));

  assert.match(definitions, /period: '6h'/);
  assert.match(definitions, /numResults: 50/);
  assert.match(definitions, /period: '1d'/);
  assert.match(definitions, /numResults: 25/);
});

test('timeline entries use monitor highlights as their rationale', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const addResults = source.slice(source.indexOf('function addResults'), source.indexOf('/* Pull a list'));

  assert.match(addResults, /Array\.isArray\(x\.highlights\)/);
});

test('product branding is Living List without the Exa prefix', () => {
  for (const file of ['margin.html', 'js/app.js', 'dash/dashboard.js', '404.html', 'README.md']) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /Exa Living Lists/);
  }
  assert.match(readFileSync('margin.html', 'utf8'), /<title>Living List<\/title>/);
});
