#!/usr/bin/env node
// Writes data/<slug>.json for the shareable dashboards, from Exa Monitors.
// Usage: EXA_API_KEY=... node scripts/snapshot.mjs --media <monitorId> --customers <monitorId> [--company Exa]
// The key is read from the environment only and is never written to the snapshot.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LISTS = {
  media: { slug: 'examediacoverage', name: 'Media coverage', sub: 'Articles mentioning their company, products or executives.' },
  customers: { slug: 'examcustomerstories', name: 'Customer stories', sub: 'Organic mentions of people building with their products.' },
};

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : undefined; };
const key = process.env.EXA_API_KEY;
if (!key) { console.error('Set EXA_API_KEY in the environment.'); process.exit(1); }
const company = opt('company') || 'Exa';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function get(path) {
  const res = await fetch('https://api.exa.ai' + path, { headers: { 'x-api-key': key } });
  if (!res.ok) throw new Error(`${path}: Exa answered ${res.status}`);
  return res.json();
}

// Same shape the app's "Export dashboard data" writes.
export function toSnapshot(listId, monitor, runs, companyName) {
  const l = LISTS[listId];
  const text = (c) => (c == null ? '' : typeof c === 'string' ? c : Object.values(c).filter((v) => typeof v === 'string').join('\n'));
  return {
    slug: l.slug, company: companyName, generatedAt: new Date().toISOString(),
    list: { id: listId, name: l.name, sub: l.sub },
    monitor: { id: monitor.id, name: monitor.name || '', query: (monitor.search && monitor.search.query) || '', status: monitor.status || '', nextRunAt: monitor.nextRunAt || null, cadence: monitor.trigger && monitor.trigger.period === '1d' ? 'daily' : (monitor.trigger && monitor.trigger.period) || 'daily' },
    runs: runs.map((r) => ({
      id: r.id, status: r.status, createdAt: r.createdAt, completedAt: r.completedAt || null, failedAt: r.failedAt || null, failReason: r.failReason || null,
      summary: text(r.output && r.output.content),
      results: ((r.output && r.output.results) || []).map((x) => ({ title: x.title || '', url: x.url || '', publishedDate: x.publishedDate || null, author: x.author || null, favicon: x.favicon || null, image: x.image || null })),
    })),
  };
}

for (const listId of Object.keys(LISTS)) {
  const id = opt(listId);
  if (!id) { console.log(`skip ${listId}: pass --${listId} <monitorId>`); continue; }
  const monitor = await get(`/monitors/${encodeURIComponent(id)}`);
  const runs = [];
  let cursor = null;
  for (let page = 0; page < 5; page++) {
    const j = await get(`/monitors/${encodeURIComponent(id)}/runs?limit=100${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`);
    runs.push(...(j.data || []));
    if (!j.hasMore || !j.nextCursor) break;
    cursor = j.nextCursor;
  }
  const snap = toSnapshot(listId, monitor, runs, company);
  const out = join(root, 'data', LISTS[listId].slug + '.json');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(snap, null, 2));
  console.log(`wrote ${out} (${runs.length} runs)`);
}
