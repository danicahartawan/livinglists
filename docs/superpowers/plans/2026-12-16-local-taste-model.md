# Local Taste Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every Living List a locally trained 385-parameter classifier that learns from add, star, and dismiss actions and guides ranking plus supplemental Exa discovery.

**Architecture:** Keep MiniLM as the fixed 384-dimensional encoder and add a pure JavaScript logistic-regression module whose per-list state is stored through the existing IndexedDB keys. App-level feedback adapters maintain one labeled example per user action, retrain deterministically, rerank within timeline periods, and construct a bounded Exa Search objective from positive public source metadata.

**Tech Stack:** Browser JavaScript ES modules, Transformers.js/MiniLM, IndexedDB, Node's built-in test runner, Exa Search API.

**Spec:** `docs/superpowers/specs/2026-12-16-local-taste-model-design.md`

## Global Constraints

- The trainable head is exactly 384 weights plus one bias.
- Model training and persistence remain in the browser; raw weights and negative examples never go to Exa.
- Opening an item is neutral.
- Ranking may reorder items only within their existing timeline period.
- Personalized discovery runs at most once per list per day unless explicitly refreshed.
- Existing lists and notes must migrate without data loss.
- Failure of personalization must not prevent ordinary list use.

## Review Focus

- Repeated star/add/dismiss actions must update one example rather than overweighting duplicate clicks.
- Reversing feedback must remove the corresponding example and deterministically retrain.
- All-positive and all-negative datasets must produce finite scores and a useful documented cold-start behavior.
- Switching lists or archives must never leak weights, examples, or discovery checkpoints.
- Corrupt/old IndexedDB records and embedding failures must fall back safely without blocking rendering.

---

### Task 1: Pure 385-parameter classifier

**Files:**
- Create: `js/taste-model.mjs`
- Create: `test/taste-model.test.mjs`

**Interfaces:**
- Produces: `createModel(dimension = 384)`, `trainModel(examples, options)`, `scoreModel(model, vector)`, and `rankByModel(items, model, vectorOf)`.

- [ ] **Step 1: Write failing classifier tests**

Test exact parameter count, deterministic learning of separable positive/negative vectors, finite all-one-class behavior, stable ties, invalid-vector handling, and non-mutation of inputs.

- [ ] **Step 2: Run tests and verify the expected missing-module failure**

Run: `node --test test/taste-model.test.mjs`

- [ ] **Step 3: Implement the minimal pure classifier API**

Use numerically stable sigmoid, deterministic full-batch gradient descent, L2 regularization on weights only, and immutable return values.

- [ ] **Step 4: Run the classifier tests and full suite**

Run: `node --test test/taste-model.test.mjs && node --test test/*.test.mjs`

### Task 2: Feedback records, migration, and isolation

**Files:**
- Create: `js/taste-feedback.mjs`
- Create: `test/taste-feedback.test.mjs`
- Modify: `js/app.js`

**Interfaces:**
- Consumes: classifier API from Task 1 and `Store.kvGet`/`Store.kvSet`.
- Produces: `upsertFeedback(record, example)`, `removeFeedback(record, exampleId)`, `migrateTasteRecord(record, notes)`, and app adapters `learnPositive`, `learnNegative`, `forgetSignal`.

- [ ] **Step 1: Write failing record tests**

Test action idempotence, label replacement, reversal/removal, v1 manual-note migration, corrupt-record recovery, and archive/list key isolation.

- [ ] **Step 2: Run tests and verify the expected missing-module failure**

Run: `node --test test/taste-feedback.test.mjs`

- [ ] **Step 3: Implement feedback records and app persistence adapters**

Preserve manual notes, cache embeddings by stable example ID, train after each successful label change, and report failures without blocking list operations.

- [ ] **Step 4: Run feedback tests and full suite**

Run: `node --test test/taste-feedback.test.mjs && node --test test/*.test.mjs`

### Task 3: Wire user actions and personalized ranking

**Files:**
- Modify: `js/app.js`
- Modify: `test/taste-profile.test.mjs`
- Create: `test/taste-actions.test.mjs`

**Interfaces:**
- Consumes: app adapters from Task 2.
- Produces: positive signals for manual notes, user-added URLs, and stars; negative signals for dismiss/hide; reversible feedback; classifier-backed `rankForTaste`.

- [ ] **Step 1: Write failing action-policy tests**

Test the signal mapping, neutral opens, undo behavior, list-period ranking boundaries, and cold-start centroid fallback.

- [ ] **Step 2: Run tests and verify they fail because action policy is absent**

Run: `node --test test/taste-actions.test.mjs test/taste-profile.test.mjs`

- [ ] **Step 3: Implement action wiring and replace centroid-only ranking**

Do not infer positive feedback from imported monitor results. Preserve the current UI behavior while attaching explicit feedback handlers.

- [ ] **Step 4: Run action tests and full suite**

Run: `node --test test/taste-actions.test.mjs test/taste-profile.test.mjs && node --test test/*.test.mjs`

### Task 4: Taste-guided Exa discovery

**Files:**
- Create: `js/taste-discovery.mjs`
- Create: `test/taste-discovery.test.mjs`
- Modify: `js/app.js`

**Interfaces:**
- Produces: `buildDiscoveryRequest(listDefinition, positiveExamples, seenUrls, now)` and `shouldRunDiscovery(checkpoint, now, explicit)`.
- Consumes: existing `exaPost('/search', body)`, entry deduplication, embedding, and classifier ranking.

- [ ] **Step 1: Write failing discovery-policy tests**

Test topic grounding, bounded positive metadata, omission of negative/private note text, URL deduplication, daily throttling, explicit refresh override, empty-positive skip, and archive/list checkpoint isolation.

- [ ] **Step 2: Run tests and verify the expected missing-module failure**

Run: `node --test test/taste-discovery.test.mjs`

- [ ] **Step 3: Implement request construction and supplemental search integration**

Use Exa Search `query`, `objective`, normal list filters, publication dates, and contents. Never mutate the monitor definition automatically.

- [ ] **Step 4: Run discovery tests and full suite**

Run: `node --test test/taste-discovery.test.mjs && node --test test/*.test.mjs`

### Task 5: Transparency, reset, documentation, and verification

**Files:**
- Modify: `js/app.js`
- Modify: `style.css`
- Modify: `README.md`
- Create: `test/taste-ui-policy.test.mjs`

**Interfaces:**
- Consumes: persisted model record and reset behavior from earlier tasks.
- Produces: settings status, privacy copy, reset action, and accurate public documentation.

- [ ] **Step 1: Write failing UI-policy tests**

Test exactly `385 parameters`, example counts, unavailable state, reset confirmation/result, and no misleading claim before training succeeds.

- [ ] **Step 2: Run tests and verify they fail for missing UI policy**

Run: `node --test test/taste-ui-policy.test.mjs`

- [ ] **Step 3: Implement status/reset UI and update README**

Document fixed MiniLM versus trainable head, feedback mapping, local privacy boundary, Exa supplemental discovery, and reset behavior.

- [ ] **Step 4: Run full automated verification**

Run: `node --test test/*.test.mjs`

- [ ] **Step 5: Run browser smoke verification**

Verify one list can add a URL, star an item, dismiss an item, reverse both actions, reload with the same model, remain isolated from another list, run explicit discovery, and reset to chronological behavior.

