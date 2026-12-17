import { averageNormalized, cosine } from './taste-profile.mjs';
import { scoreModel } from './taste-model.mjs';
import { emptyFeedbackRecord } from './taste-feedback.mjs';

export function actionFeedback(action, entry, active = true) {
  if (!entry?.id || action === 'open') return { mode: 'none' };
  const exampleId = `${action}:entry:${entry.id}`;
  if (action === 'add-url') return { mode: 'upsert', exampleId, label: 1, kind: 'added-url' };
  if (action === 'star') return active
    ? { mode: 'upsert', exampleId, label: 1, kind: 'star' }
    : { mode: 'remove', exampleId };
  if (action === 'dismiss') return active
    ? { mode: 'upsert', exampleId, label: 0, kind: 'dismiss' }
    : { mode: 'remove', exampleId };
  return { mode: 'none' };
}

export function scoreTaste(record, vector) {
  const examples = Object.values(record?.examples || {});
  const labels = new Set(examples.map((example) => example.label));
  if (labels.has(0) && labels.has(1)) return scoreModel(record.model, vector);
  const positives = examples.filter((example) => example.label === 1).map((example) => example.vector);
  const negatives = examples.filter((example) => example.label === 0).map((example) => example.vector);
  const inverse = !positives.length && negatives.length;
  const profile = averageNormalized(inverse ? negatives : positives);
  const similarity = profile && cosine(profile, vector);
  if (similarity === null || similarity === undefined) return null;
  const score = (similarity + 1) / 2;
  return inverse ? 1 - score : score;
}

export function rankWithTaste(items, record, vectorOf) {
  return [...items]
    .map((item, index) => ({ item, index, score: scoreTaste(record, vectorOf(item)) }))
    .sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity) || a.index - b.index)
    .map(({ item }) => item);
}

export function tasteStatus(record, error = null) {
  if (!record || error) return {
    label: 'Unavailable', detail: error?.message || 'Personalization storage is unavailable.', exampleCount: 0, parameterCount: 385,
  };
  const exampleCount = Object.keys(record.examples || {}).length;
  const parameterCount = (record.model?.weights?.length || 384) + 1;
  return {
    label: record.trainedAt && exampleCount ? 'Personalized' : 'Learning',
    detail: exampleCount ? `${exampleCount} training example${exampleCount === 1 ? '' : 's'}` : 'No training examples yet',
    exampleCount,
    parameterCount,
  };
}

export function resetTasteRecord(_record, dimension = 384) {
  return emptyFeedbackRecord(dimension);
}
