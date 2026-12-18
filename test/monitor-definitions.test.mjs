import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('list synchronization checkpoints runs and paginates until caught up', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const syncList = source.slice(source.indexOf('async function syncList'), source.indexOf('/* The strip above'));

  assert.match(syncList, /monitor-run:/);
  assert.match(syncList, /nextCursor/);
  assert.match(syncList, /limit=10/);
  assert.doesNotMatch(syncList, /\/runs\?limit=1(?:[&`])/);
});

test('browser defaults contain only generic curiosity lists', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const definitions = source.slice(source.indexOf('const LIST_DEFS'), source.indexOf('const listDef'));

  assert.match(definitions, /const LIST_DEFS = \{\};/);
});

test('timeline entries use monitor highlights as their rationale', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const addResults = source.slice(source.indexOf('function addResults'), source.indexOf('/* Pull a list'));

  assert.match(addResults, /Array\.isArray\(x\.highlights\)/);
});

test('product branding is Living List without the Exa prefix', () => {
  for (const file of ['index.html', 'js/app.js', '404.html', 'README.md']) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /Exa Living Lists/);
  }
  assert.match(readFileSync('index.html', 'utf8'), /<title>Living List<\/title>/);
});

test('manual notes teach a list through a list-scoped taste record', () => {
  const source = readFileSync('js/app.js', 'utf8');

  assert.match(source, /taste-profile\.mjs/);
  assert.match(source, /taste-profile:\$\{context\.sourceId\}:\$\{p\}/);
  assert.match(source, /personalizeNote\(p, note\)/);
  assert.match(source, /Used for recommendations/);
});

test('pasted URLs are enriched with Exa Contents before embedding', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const enrichment = source.slice(source.indexOf('async function enrichTasteText'), source.indexOf('async function personalizeNote'));

  assert.match(enrichment, /exaPost\('\/contents'/);
  assert.match(enrichment, /urls/);
  assert.match(enrichment, /maxCharacters/);
});

test('timeline rows use taste-aware ordering without replacing date grouping', () => {
  const source = readFileSync('js/app.js', 'utf8');
  const timeline = source.slice(source.indexOf('function renderTimeline'), source.indexOf('function wireItems'));

  assert.match(timeline, /rankForTaste\(es/);
  assert.match(timeline, /startOf\(e\.createdAt, unit\)/);
});

test('taste work captures archive context before awaiting and publishes atomically', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const store = readFileSync('js/store.js', 'utf8');
  const personalization = app.slice(app.indexOf('/* ---------- local taste'), app.indexOf('/* Turn search'));

  assert.match(store, /async function archiveIdentity/);
  assert.match(store, /isSameEntry/);
  assert.match(personalization, /captureTasteContext\(p\)/);
  assert.match(personalization, /const draft = cloneTaste\(record\)/);
  assert.match(personalization, /TASTE\.records\.set\(key, draft\)/);
  assert.doesNotMatch(personalization, /Store\.kvSet\(tasteKey\(p\), record\)/);
});

test('personalization reports IndexedDB load failures instead of staying pending', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const personalize = app.slice(app.indexOf('async function personalizeNote'), app.indexOf('/* Turn search'));

  assert.ok(personalize.indexOf('try {') < personalize.indexOf('await loadTaste'));
  assert.match(personalize, /status: 'error'/);
});

test('taste jobs are serialized and manual notes use archive identity', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const personalization = app.slice(app.indexOf('/* ---------- local taste'), app.indexOf('/* Turn search'));

  assert.match(app, /jobs: new Map\(\)/);
  assert.match(personalization, /queueTasteJob/);
  assert.match(personalization, /manual-notes:\$\{source\.tasteId \|\| source\.key\}:\$\{p\}/);
});

test('read-only archive identity survives content and timestamp updates', () => {
  const store = readFileSync('js/store.js', 'utf8');
  const fingerprint = store.slice(store.indexOf('function fingerprintFiles'), store.indexOf('async function archiveIdentity'));

  assert.doesNotMatch(fingerprint, /lastModified|\.size/);
  assert.match(fingerprint, /rootName/);
  assert.doesNotMatch(fingerprint, /files\.keys\(\)/);
});

test('taste reset is serialized and discovery cannot merge into a switched archive', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const reset = app.slice(app.indexOf('async function resetTaste'), app.indexOf('/* Pull a list'));
  const discovery = app.slice(app.indexOf('async function runTasteDiscovery'), app.indexOf('async function resetTaste'));
  assert.match(reset, /queueTasteJob\(context/);
  assert.match(discovery, /S\.source !== context\.source/);
});

test('taste action failures are visible in model status', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const action = app.slice(app.indexOf('async function applyTasteAction'), app.indexOf('async function personalizeNote'));
  assert.match(action, /TASTE\.errors\.set/);
  assert.match(action, /TASTE\.errors\.delete/);
});

test('manual notes are rendered first as Important source cards', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const notes = app.slice(app.indexOf('function renderDashTab'), app.indexOf('new MutationObserver'));

  assert.match(notes, /const manualSources = manualNotes\.map/);
  assert.match(notes, /manual-source-card/);
  assert.match(notes, /\$\{manualSources\}\$\{visibleSources\.map/);
  assert.match(notes, /Train your list/);
});

test('notes summarize saved list items even when they do not have URLs', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const notes = app.slice(app.indexOf('function renderDashTab'), app.indexOf('new MutationObserver'));
  assert.match(notes, /shown\(p\)\.filter\(\(e\) => !e\.deleted\)/);
  assert.match(notes, /const url = linkOf\(e\)/);
  assert.doesNotMatch(notes, /New Exa results will appear here/);
  assert.doesNotMatch(notes, /Next steps for today|nextSteps/);
  assert.doesNotMatch(notes, /The strongest lead is|For another useful angle/);
  assert.match(notes, /I’d start with.*because it’s/);
});

test('the open-source demo starts blank without personal hardcoded discoveries', () => {
  const entries = JSON.parse(readFileSync('demo/entries.json', 'utf8'));
  const app = readFileSync('js/app.js', 'utf8');
  assert.deepEqual(entries, []);
  assert.doesNotMatch(app, /class="note-cite/);
});

test('handoff language is Codex-specific and overview details are bounded', () => {
  const app = readFileSync('js/app.js', 'utf8');
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /Pass to Codex/);
  assert.doesNotMatch(html, />Hand off</);
  assert.match(app, /detail\.length > 220/);
  assert.match(app, /Posted on/);
});

test('the app is served exclusively from the site root', () => {
  const serve = readFileSync('serve.json', 'utf8');
  const notFound = readFileSync('404.html', 'utf8');
  assert.match(serve, /"destination": "\/index\.html"/);
  assert.doesNotMatch(serve, /margin\.html/);
  assert.doesNotMatch(notFound, /href="\/margin/);
});
