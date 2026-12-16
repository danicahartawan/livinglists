const TRANSFORMERS_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
const MODEL_ID = 'onnx-community/all-MiniLM-L6-v2-ONNX';

let extractorPromise;

export function urlsIn(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s<>"']+/gi) || [];
  return [...new Set(matches.map((url) => {
    let clean = url.replace(/[,.;!?\]}]+$/g, '');
    while (clean.endsWith(')') && (clean.match(/\(/g) || []).length < (clean.match(/\)/g) || []).length) clean = clean.slice(0, -1);
    return clean;
  }))];
}

function validVector(vector, length) {
  return Array.isArray(vector)
    && (!length || vector.length === length)
    && vector.length > 0
    && vector.every(Number.isFinite);
}

export function averageNormalized(vectors) {
  const first = (vectors || []).find((vector) => validVector(vector));
  if (!first) return null;
  const usable = vectors.filter((vector) => validVector(vector, first.length));
  const mean = first.map((_, index) => usable.reduce((sum, vector) => sum + vector[index], 0) / usable.length);
  const magnitude = Math.hypot(...mean);
  return magnitude > 0 && Number.isFinite(magnitude) ? mean.map((value) => value / magnitude) : null;
}

export function cosine(a, b) {
  if (!validVector(a) || !validVector(b, a.length)) return null;
  const aMagnitude = Math.hypot(...a);
  const bMagnitude = Math.hypot(...b);
  if (!aMagnitude || !bMagnitude) return null;
  const score = a.reduce((sum, value, index) => sum + value * b[index], 0) / (aMagnitude * bMagnitude);
  return Number.isFinite(score) ? score : null;
}

export function rankByTaste(items, profile, vectorOf) {
  if (!validVector(profile)) return [...items];
  return items
    .map((item, index) => ({ item, index, score: cosine(profile, vectorOf(item)) }))
    .sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity) || a.index - b.index)
    .map(({ item }) => item);
}

async function extractor(progress) {
  if (!extractorPromise) {
    extractorPromise = import(TRANSFORMERS_URL)
      .then(({ pipeline }) => pipeline('feature-extraction', MODEL_ID, {
        dtype: 'q4f16',
        progress_callback: progress,
      }))
      .catch((error) => {
        extractorPromise = null;
        throw error;
      });
  }
  return extractorPromise;
}

export async function embedTexts(texts, progress = () => {}) {
  const values = (texts || []).map((text) => String(text || '').trim().slice(0, 12000));
  if (!values.length || values.some((text) => !text)) throw new Error('Text is required for personalization.');
  const pipe = await extractor(progress);
  const output = await pipe(values, { pooling: 'mean', normalize: true });
  return output.tolist();
}
