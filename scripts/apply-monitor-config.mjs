import { pathToFileURL } from 'node:url';

import { MONITOR_DEFINITIONS } from '../server/monitor-definitions.mjs';

const monitorIds = {
  mediaCoverage: 'monitor_201m9bn61je01nzs2jeekzz6vfh1v',
  customerStories: 'monitor_201m9bn628e01cqpqs23q4wz3dx0z',
};

export function monitorUpdates() {
  return Object.entries(monitorIds).map(([key, id]) => ({
    id,
    body: MONITOR_DEFINITIONS[key],
  }));
}

async function apply() {
  const shouldApply = process.argv.includes('--apply');
  const updates = monitorUpdates();
  if (!shouldApply) {
    console.log(JSON.stringify(updates, null, 2));
    console.log('\nDry run only. Pass --apply to PATCH the existing monitors.');
    return;
  }

  const apiKey = process.env.EXA_API_KEY;
  if (!apiKey) throw new Error('EXA_API_KEY is required');

  for (const update of updates) {
    const response = await fetch(`https://api.exa.ai/monitors/${encodeURIComponent(update.id)}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify(update.body),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`${update.id}: ${response.status} ${JSON.stringify(payload)}`);
    console.log(`${update.id}: ${payload.status || 'updated'} · ${payload.trigger?.period || update.body.trigger.period} · ${payload.search?.numResults || update.body.search.numResults} results`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  apply().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

