import { readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const root = new URL('../', import.meta.url);
const entriesPath = new URL('demo/entries.json', root);
const enrichmentPath = new URL('data/enrichment-50.json', root);
const entries = JSON.parse(await readFile(entriesPath, 'utf8'));
const groups = JSON.parse(await readFile(enrichmentPath, 'utf8'));
const projects = ['Media coverage', 'Customer stories', 'Portfolios', 'Models worth trying', 'Devtools', 'People to follow', 'Berkeley food reviews'];
const supplement = JSON.parse(await readFile(new URL('data/enrichment-50-supplement.json', root), 'utf8'));
projects.forEach((project, index) => groups[index].push(...(supplement[project] || [])));
const tabs = ['Coverage', 'Build', 'Portfolio', 'Model', 'Tool', 'Person', 'Review'];
const existingByProject = new Map(projects.map((project) => [project, new Set(entries.filter((entry) => entry.project === project).map((entry) => String(entry.link || '').replace(/\/$/, '')))]));

const sentence = (text, title) => {
  const clean = String(text || '').replace(/\s+/g, ' ').replace(String(title || ''), '').trim();
  const first = clean.match(/^.{40,260}?[.!?](?:\s|$)/)?.[0] || clean.slice(0, 240);
  return first.trim() || ('A useful source for ' + title + '.');
};
const dateOf = (value, offset) => {
  const parsed = Date.parse(value);
  if (Number.isFinite(parsed)) return new Date(parsed).toISOString().replace(/\.\d{3}Z$/, 'Z');
  return new Date(Date.UTC(2026, 11, 12 - (offset % 45), 12, offset % 60)).toISOString().replace(/\.\d{3}Z$/, 'Z');
};

groups.forEach((items, groupIndex) => {
  const project = projects[groupIndex];
  const existing = existingByProject.get(project);
  items.forEach((item, itemIndex) => {
    const normalized = item.url.replace(/\/$/, '');
    if (existing.has(normalized)) return;
    existing.add(normalized);
    const createdAt = dateOf(item.published, itemIndex + groupIndex * 7);
    const host = new URL(item.url).hostname.replace(/^www\./, '');
    const rationale = sentence(item.highlight, item.title);
    entries.push({
      id: randomUUID().toUpperCase(), kind: 'link', project, title: item.title,
      label: host, windowTitle: item.title, rationale, body: '', link: item.url,
      sourceApp: host, createdAt, tab: tabs[groupIndex], tags: [], alternatives: '', seed: true,
      ai: { createdAt, model: 'exa-enrichment', title: item.title, topic: tabs[groupIndex], tags: [tabs[groupIndex].toLowerCase()], seen: rationale, visibleText: item.title },
    });
  });
});

await writeFile(entriesPath, JSON.stringify(entries, null, 1) + '\n');
const counts = Object.fromEntries(projects.map((project) => [project, entries.filter((entry) => entry.project === project).length]));
console.log(counts);
if (Object.values(counts).some((count) => count !== 50)) throw new Error('Every list must contain exactly 50 entries.');
