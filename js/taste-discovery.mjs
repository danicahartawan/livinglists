const DAY_MS = 24 * 60 * 60 * 1000;

export function shouldRunDiscovery(checkpoint, now = new Date(), explicit = false) {
  if (explicit) return true;
  const last = new Date(checkpoint?.ranAt || 0).getTime();
  return !Number.isFinite(last) || now.getTime() - last >= DAY_MS;
}

export function buildDiscoveryRequest(listDefinition, examples, _seenUrls = [], now = new Date()) {
  const query = String(listDefinition?.query || '').trim();
  if (!query) return null;
  const preferences = (examples || [])
    .filter((example) => {
      if (example?.label !== 1 || typeof example.publicText !== 'string' || !example.publicText.trim()) return false;
      try { return ['http:', 'https:'].includes(new URL(example.url).protocol); } catch { return false; }
    })
    .slice(0, 5)
    .map((example) => example.publicText.trim().slice(0, 280));
  if (!preferences.length) return null;
  const prefix = `Find novel, recently published results for this list. Rank pages that resemble these explicitly liked public sources, while avoiding duplicates and near-duplicates of them:\n`;
  const objective = (prefix + preferences.map((text) => `- ${text}`).join('\n')).slice(0, 2000);
  const request = {
    query,
    objective,
    type: 'auto',
    numResults: 20,
    contents: { text: { maxCharacters: 1200 } },
    endPublishedDate: now.toISOString(),
  };
  if (listDefinition.since) request.startPublishedDate = listDefinition.since;
  if (listDefinition.include?.length) request.includeDomains = [...listDefinition.include];
  if (listDefinition.exclude?.length) request.excludeDomains = [...listDefinition.exclude];
  return request;
}
