import { createModel, trainModel } from './taste-model.mjs';

const objectMap = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const copyVector = (value) => Array.isArray(value) && value.every(Number.isFinite) ? [...value] : null;

export function tasteRecordKey(archiveId, listName) {
  return `taste-profile:${archiveId}:${listName}`;
}

export function emptyFeedbackRecord(dimension = 384) {
  return {
    version: 2,
    examples: {},
    entries: {},
    model: createModel(dimension),
    trainedAt: null,
    discovery: null,
  };
}

function cloneRecord(record) {
  const examples = {};
  for (const [id, example] of Object.entries(objectMap(record.examples))) {
    const vector = copyVector(example?.vector);
    if (vector && (example.label === 0 || example.label === 1)) examples[id] = { ...example, id, vector };
  }
  const entries = {};
  for (const [id, vector] of Object.entries(objectMap(record.entries))) {
    const copy = copyVector(vector);
    if (copy) entries[id] = copy;
  }
  const weights = copyVector(record.model?.weights);
  return {
    version: 2,
    examples,
    entries,
    model: weights && Number.isFinite(record.model?.bias) ? { weights, bias: record.model.bias } : createModel(),
    trainedAt: typeof record.trainedAt === 'string' ? record.trainedAt : null,
    discovery: record.discovery && typeof record.discovery === 'object' ? { ...record.discovery } : null,
  };
}

export function upsertFeedback(record, example) {
  const next = cloneRecord(record || emptyFeedbackRecord());
  const vector = copyVector(example?.vector);
  if (!example?.id || !vector || (example.label !== 0 && example.label !== 1)) return next;
  const value = { ...example, id: String(example.id), vector };
  if (JSON.stringify(next.examples[value.id]) === JSON.stringify(value)) return next;
  next.examples[value.id] = value;
  return next;
}

export function removeFeedback(record, exampleId) {
  const next = cloneRecord(record || emptyFeedbackRecord());
  delete next.examples[String(exampleId)];
  return next;
}

export function retrainFeedback(record, options = {}) {
  const next = cloneRecord(record || emptyFeedbackRecord());
  const examples = Object.values(next.examples);
  const dimension = examples.find((example) => example.vector)?.vector.length || next.model.weights.length || 384;
  next.model = trainModel(examples, { dimension, ...options });
  next.trainedAt = examples.length ? new Date().toISOString() : null;
  return next;
}

export function migrateTasteRecord(record, notes = []) {
  if (record?.version === 2 && record.examples && typeof record.examples === 'object' && !Array.isArray(record.examples)
    && record.entries && typeof record.entries === 'object' && !Array.isArray(record.entries)) return cloneRecord(record);
  if (!record || typeof record !== 'object' || Array.isArray(record)) return emptyFeedbackRecord();

  const legacyReferences = objectMap(record.references);
  const legacyEntries = objectMap(record.entries);
  if (!Object.keys(legacyReferences).length && !Object.keys(legacyEntries).length) return emptyFeedbackRecord();
  let migrated = emptyFeedbackRecord(
    Object.values(legacyReferences).find(Array.isArray)?.length
      || Object.values(legacyEntries).find(Array.isArray)?.length
      || 384,
  );
  migrated.entries = Object.fromEntries(Object.entries(legacyEntries)
    .map(([id, vector]) => [id, copyVector(vector)])
    .filter(([, vector]) => vector));
  const noteIds = new Set((notes || []).map((note) => String(note.id)));
  for (const [id, rawVector] of Object.entries(legacyReferences)) {
    const vector = copyVector(rawVector);
    if (!vector || (noteIds.size && !noteIds.has(String(id)))) continue;
    migrated = upsertFeedback(migrated, { id: `note:${id}`, label: 1, vector, kind: 'manual-note' });
  }
  return retrainFeedback(migrated);
}
