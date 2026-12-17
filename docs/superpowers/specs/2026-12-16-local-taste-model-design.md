# Local 385-Parameter Taste Model Design

## Goal

Make Living Lists truthfully behave as described: every list owns a tiny 385-parameter model that learns locally from explicit positive and negative actions, personalizes ranking, and guides future Exa discovery.

## User-facing behavior

- Every list has an independent model with 384 weights and one bias.
- Adding a URL, adding a manual note, or starring an item is a positive example.
- Dismissing or hiding an item is a negative example.
- Opening an item is neutral.
- Undoing a star or restoring a dismissed item removes that example and retrains from the remaining examples.
- Training and model storage happen in the browser. Exa receives a compact discovery objective derived from positive examples only; raw model weights and negative examples never leave the browser.
- A reset control deletes a list's learned examples, weights, and personalized discovery checkpoint.
- Before the list has both positive and negative feedback, cosine similarity to the positive centroid provides a useful cold start. Once both classes exist, the learned classifier score is used.

## Model

MiniLM remains a fixed feature extractor that returns normalized 384-dimensional embeddings. Each list trains a binary logistic-regression head:

`p(interesting | x) = sigmoid(dot(weights, x) + bias)`

The trainable state is exactly 385 floating-point values. Training uses deterministic full-batch gradient descent with L2 regularization, a fixed learning rate, and a fixed epoch count. Training data stores one current label per source action so repeated clicks do not duplicate examples.

The existing manual-note centroid is migrated by embedding the saved notes as positive examples. Existing URL entries are not silently treated as likes; only URLs newly added by the user become positive signals.

## Ranking and discovery

Timeline items remain grouped chronologically. Items within the same time period are reordered by the list model, preserving the product's timeline structure.

Normal Exa monitor results remain the broad discovery stream. After enough positive feedback exists, a user-triggered refresh may also run one personalized Exa Search request. Its query remains grounded in the list's configured topic, while its `objective` summarizes the strongest positive examples and asks for novel, non-duplicate results resembling those interests. Returned candidates are embedded, scored locally, deduplicated, and merged into the list. This produces genuinely different discoveries without sending private notes verbatim when a safe title or URL-derived description is available.

Personalized discovery is bounded to one supplemental search per list per day unless the user explicitly requests a refresh. It never creates or changes an Exa monitor automatically.

## Interface

- Cards expose Star and Dismiss actions where they are already presented.
- Feedback is reversible.
- Settings shows `Taste model · N examples · 385 parameters`, a short privacy explanation, and Reset.
- Recommendation status distinguishes `Learning` from `Personalized` and never claims training succeeded after an embedding or storage failure.

## Persistence and privacy

Model records are namespaced by archive identity and list name in IndexedDB. A record contains version, weights, bias, examples, cached entry embeddings, training timestamp, and the personalized-search checkpoint. Archive and list isolation are mandatory.

No model data is written to the repository, exported archive, Exa monitor, or share dashboard. Exa receives only the normal search fields plus a bounded discovery objective assembled from non-sensitive positive source metadata.

## Compatibility

- If model download, embedding, or IndexedDB fails, the list remains usable in chronological order and reports personalization as unavailable.
- Existing manual notes and list data remain intact.
- The fixed MiniLM model continues loading from the existing Transformers.js integration.
- The feature requires no backend and no new runtime dependency.

