#!/usr/bin/env node
// Builds data/examediacoverage.json and data/examcustomerstories.json from the lists in an archive folder
// (default: demo/). Each day with articles becomes one "run" in the dashboard. No API key needed.
// Usage: node scripts/dashboards-from-archive.mjs [archiveDir]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] || join(root, 'demo');
const SINCE = '2026-12-01'; // the dashboards cover what the monitors watch: Dec 1 onward
const LISTS = [
  { project: 'Media coverage', slug: 'examediacoverage', sub: 'Articles mentioning their company, products or executives.' },
  { project: 'Customer stories', slug: 'examcustomerstories', sub: 'Organic mentions of people building with their products.' },
];
const entries = JSON.parse(await readFile(join(dir, 'entries.json'), 'utf8'));
let summaries = {};
try { summaries = JSON.parse(await readFile(join(dir, 'summaries.json'), 'utf8')); } catch { /* none */ }

for (const l of LISTS) {
  const mine = entries.filter((e) => e.project === l.project && e.link && String(e.createdAt) >= SINCE).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const days = new Map();
  for (const e of mine) { const k = e.createdAt.slice(0, 10); if (!days.has(k)) days.set(k, []); days.get(k).push(e); }
  const runs = [...days].map(([day, es]) => {
    const ids = new Set(es.map((e) => e.id.slice(0, 8)));
    const s = Object.values(summaries).find((x) => !x.hidden && (x.sources || []).some((id) => ids.has(id)));
    const at = es[0].createdAt;
    return {
      id: 'day-' + day, status: 'completed', createdAt: at, completedAt: at, failedAt: null, failReason: null,
      summary: s ? `${s.title}. ${s.summary}` : '',
      results: es.map((e) => ({ title: e.title, url: e.link, publishedDate: e.createdAt, author: null, favicon: null, image: e.imageFile ? '/demo/images/' + e.imageFile : null })),
    };
  });
  const snap = {
    slug: l.slug, company: 'Exa', generatedAt: new Date().toISOString(),
    list: { id: l.slug, name: l.project, sub: l.sub },
    monitor: { id: null, name: `${l.project} (from the archive)`, query: '', status: '', nextRunAt: null, cadence: 'as articles are added' },
    runs,
  };
  const out = join(root, 'data', l.slug + '.json');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(snap, null, 2));
  console.log(`wrote ${out}: ${mine.length} articles over ${runs.length} days`);
}
