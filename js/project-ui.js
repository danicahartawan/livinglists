'use strict';

function projectArtIndex(name, count = 9) {
  let hash = 2166136261;
  for (const char of String(name || '')) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const raw = Math.abs(hash >>> 0) % Math.max(1, count);
  const cropOrder = [7, 0, 2, 3, 4, 5, 6, 8, 1];
  return count === 9 ? cropOrder[raw] : raw;
}

function projectSummary(project, entries, recentLimit = 5) {
  const mine = entries
    .filter((entry) => entry.project === project)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return {
    project,
    count: mine.length,
    latestAt: mine[0]?.createdAt || null,
    recentIds: mine.slice(0, recentLimit).map((entry) => entry.id),
  };
}

function isPaperPixel(red, green, blue) {
  return Math.min(red, green, blue) > 218 && Math.max(red, green, blue) - Math.min(red, green, blue) < 24;
}

window.ProjectUI = { projectArtIndex, projectSummary, isPaperPixel };
