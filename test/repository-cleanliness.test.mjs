import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('README contains only the approved Living Lists description', async () => {
  assert.equal(
    (await read('README.md')).trim(),
    '# Living Lists\n\nBuild a personal search engine that learns your taste with just 385 trainable parameters using Exa & your laptop.',
  );
});

test('canonical source contains no Margin or Rachel prototype branding', async () => {
  const paths = ['index.html', 'style.css', 'js/app.js', 'js/store.js', 'js/zoom-math.js', 'js/zoom-math.cjs'];
  for (const path of paths) {
    const source = await read(path);
    assert.doesNotMatch(source, /\bMargin\b|margin-web|application\/x-margin|Rache?lLLM/, path);
  }
});

test('the canonical app has no personal hardcoded starter lists', async () => {
  const source = await read('js/app.js');
  assert.doesNotMatch(source, /Models worth trying|Cool companies|People to follow|Berkeley food reviews|Media coverage|Customer stories|Competitors/);
});

test('prototype and generated directories are absent', async () => {
  const removed = ['rachel-exact', 'case-study', 'case-study-draft', 'output', 'next-assets', 'examediacoverage', 'examcustomerstories', 'dash'];
  for (const path of removed) {
    await assert.rejects(access(join(new URL(root).pathname, path)), undefined, path);
  }
});
