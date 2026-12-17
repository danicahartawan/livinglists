function finiteVector(vector, dimension) {
  return Array.isArray(vector)
    && vector.length === dimension
    && vector.every(Number.isFinite);
}

function sigmoid(value) {
  if (value >= 0) {
    const z = Math.exp(-value);
    return 1 / (1 + z);
  }
  const z = Math.exp(value);
  return z / (1 + z);
}

export function createModel(dimension = 384) {
  const size = Number.isInteger(dimension) && dimension > 0 ? dimension : 384;
  return { weights: Array(size).fill(0), bias: 0 };
}

export function scoreModel(model, vector) {
  if (!model || !finiteVector(model.weights, model.weights?.length || 0)
    || !Number.isFinite(model.bias) || !finiteVector(vector, model.weights.length)) return null;
  let logit = model.bias;
  for (let index = 0; index < vector.length; index += 1) logit += model.weights[index] * vector[index];
  return sigmoid(logit);
}

export function trainModel(examples, options = {}) {
  const dimension = Number.isInteger(options.dimension) && options.dimension > 0
    ? options.dimension
    : (examples || []).find((example) => Array.isArray(example?.vector))?.vector.length || 384;
  const epochs = Number.isInteger(options.epochs) && options.epochs >= 0 ? options.epochs : 120;
  const learningRate = Number.isFinite(options.learningRate) ? options.learningRate : 0.25;
  const l2 = Number.isFinite(options.l2) && options.l2 >= 0 ? options.l2 : 0.001;
  const usable = (examples || []).filter((example) =>
    finiteVector(example?.vector, dimension) && (example.label === 0 || example.label === 1));
  const model = createModel(dimension);
  if (!usable.length) return model;

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const gradient = Array(dimension).fill(0);
    let biasGradient = 0;
    for (const example of usable) {
      const prediction = scoreModel(model, example.vector);
      const error = prediction - example.label;
      for (let index = 0; index < dimension; index += 1) gradient[index] += error * example.vector[index];
      biasGradient += error;
    }
    for (let index = 0; index < dimension; index += 1) {
      const meanGradient = gradient[index] / usable.length + l2 * model.weights[index];
      model.weights[index] -= learningRate * meanGradient;
    }
    model.bias -= learningRate * (biasGradient / usable.length);
  }
  return { weights: [...model.weights], bias: model.bias };
}

export function rankByModel(items, model, vectorOf) {
  return [...items]
    .map((item, index) => ({ item, index, score: scoreModel(model, vectorOf(item)) }))
    .sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity) || a.index - b.index)
    .map(({ item }) => item);
}
