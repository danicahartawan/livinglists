import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('timeline web results use browser-tab chrome instead of logo-only tiles', () => {
  assert.match(app, /timeline-tab-chrome/);
  assert.match(app, /timeline-tab-title/);
  assert.match(app, /timeline-tab-host/);
  assert.match(css, /\.timeline-tab-chrome/);
  assert.match(css, /\.timeline-tab-favicon/);
});
