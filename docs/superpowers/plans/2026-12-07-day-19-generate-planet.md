# One-Click Planet Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate a complete, editable forest, village, or desert planet from a theme and an integer seed, without changing the project schema or exceeding the 2,000-object limit.

**Architecture:** A pure generator module composes the existing deterministic brush/store pipeline over hand-authored spherical regions. A focused dialog binds theme, seed, randomization, validation, and bilingual copy; the editor reuses its existing replacement confirmation, forcing confirmation for any nonempty destination planet. Generated output is an ordinary schema-2 project, so every existing edit, persistence, library, PNG, and offline HTML path applies unchanged.

**Tech Stack:** JavaScript, Three.js, Vite, Node.js 24, native HTML dialogs, Lucide.

**Spec:** `DAILY_PLAN.md` Day 19 and `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`.

## Global Constraints

- Keep schema versions 1 and 2, the 2,000-object limit, 40-step history, 2 MB import limit, MIT license, bilingual UI/README, and offline exports.
- Generate only existing brush/object types so every result remains editable in place.
- The same theme and seed must reproduce exactly; materially different seeds must produce different layouts.
- A nonempty current planet always requires confirmation before generation replaces it.
- Do not add a backend, account, API key, dependency, or persisted generator configuration.

## Review Focus

- Seed `0` and `4294967295` must remain valid and deterministic rather than being confused with falsy or signed values.
- Prototype-like or malformed theme inputs must reject explicitly without entering the recipe lookup.
- A saved but nonempty planet must still be protected from one-click replacement.
- Multiple brushes sharing a globe must never overlap footprints or duplicate saved IDs.
- Generated projects must survive ordinary editing, JSON round-trip, local recovery storage, and offline HTML without generator-only runtime state.

---

### Task 1: Generate, Replace, and Verify Complete Editable Planets

**Files:**
- Create: `prototype/studio/generator.js`
- Create: `prototype/studio/generator-ui.js`
- Test: `tests/studio-generator.test.js`
- Modify: `prototype/index.html`
- Modify: `prototype/studio/main.js`
- Modify: `prototype/studio/i18n.js`
- Modify: `prototype/studio/style.css`
- Modify: `README.md`
- Modify: `README.zh-CN.md`

**Interfaces:**

- Produces: `GENERATOR_THEMES: readonly ['forest', 'village', 'desert']`
- Produces: `generatePlanet(theme: 'forest' | 'village' | 'desert', seed: integer 0..4294967295, locale = 'zh-CN') -> schema-2 project`
- Produces: `bindGenerator({ getLocale, onOpen, onGenerate, announce }) -> { render() }`
- Consumes: `createProject`, `createStore`, `MAX_OBJECTS`, `parseProject`, `BRUSHES`, `buildHTML`, `t`.
- Editor integration: `requestReplace(next, libraryId = null, { confirmNonempty = false, successKey = 'planetLoaded' } = {})`.

- [x] **Step 1: Write the failing generator tests**

Add `tests/studio-generator.test.js` with tests that assert:

```js
assert.deepEqual(GENERATOR_THEMES, ['forest', 'village', 'desert']);
assert.equal(generatePlanet('forest', 42, 'en').settings.environment, 'grass');
assert.equal(generatePlanet('village', 42, 'en').settings.environment, 'grass');
assert.equal(generatePlanet('desert', 42, 'en').settings.environment, 'desert');
assert.deepEqual(generatePlanet('forest', 42, 'en'), generatePlanet('forest', 42, 'en'));
assert.notDeepEqual(generatePlanet('forest', 42, 'en').objects, generatePlanet('forest', 43, 'en').objects);
assert.equal(generatePlanet('desert', 0, 'en').name, 'Dune Oasis Planet');
assert.equal(generatePlanet('village', 4294967295, 'en').seed, 4294967295);
assert.throws(() => generatePlanet('__proto__', 42, 'en'), e => e.code === 'invalidGeneratorTheme');
assert.throws(() => generatePlanet('forest', -1, 'en'), e => e.code === 'invalidGeneratorSeed');
```

Across all three themes, also assert: at least 200 objects; unique valid IDs; unit directions; intended type mix; all pairwise footprints non-overlapping; `objects.length <= MAX_OBJECTS`; exact `parseProject(JSON.stringify(project))`; the project opens in `createStore`, allows one edit/undo, and embeds exactly in `buildHTML`.

- [x] **Step 2: Run the focused test to verify RED**

Run: `env PATH="/opt/homebrew/opt/node@24/bin:$PATH" node --test tests/studio-generator.test.js`

Expected: FAIL because `prototype/studio/generator.js` or `generatePlanet` does not exist.

- [x] **Step 3: Implement the pure generator**

Create `prototype/studio/generator.js`. Validate theme with owner lookup and seed with `Number.isInteger(seed) && seed >= 0 && seed <= 4294967295`. Build each recipe from an ordinary `createProject(seed)`, set its localized generated name, environment, non-snow settings and theme view, then replay deterministic spherical brush strokes through `createStore`. Return the store project. Use existing mixed, tree, house, broadleaf, flowers, rock, mushroom and cactus brushes only.

- [x] **Step 4: Run the focused test and full suite to verify GREEN**

Run: `env PATH="/opt/homebrew/opt/node@24/bin:$PATH" node --test tests/studio-generator.test.js`

Expected: PASS.

Run: `env PATH="/opt/homebrew/opt/node@24/bin:$PATH" npm test`

Expected: all previous 187 tests plus the new generator tests pass.

- [x] **Step 5: Add the generator dialog and replacement protection**

Add a top-toolbar generator button and a dialog with three image-backed theme radios, an integer seed field, a random-seed icon button, validation feedback, Cancel, and Generate. Bind it in `generator-ui.js`; close the generator and cancel unfinished editor work before handing a generated project to `requestReplace`. Extend replacement behavior so `confirmNonempty: true` opens the existing confirmation dialog whenever the destination has objects, even if those objects were previously saved. Keep templates, library opens, imports, and new-project behavior unchanged.

- [x] **Step 6: Add bilingual copy and responsive styling**

Add keys for the toolbar label, dialog title, theme labels/details, generated names, seed label, random action, submit action, invalid seed/theme, generic failure, safe nonempty replacement description, and generated-success status. Ensure the dialog fits at 390 and 360 CSS pixels, has focus-visible states, and stays within a 640-pixel-tall viewport. Update both README feature tables, creation instructions, controls, and compatibility notes without adding new schema claims.

- [x] **Step 7: Verify the complete local release candidate**

Run: `env PATH="/opt/homebrew/opt/node@24/bin:$PATH" npm test`

Expected: all tests pass with no warnings.

Run: `env PATH="/opt/homebrew/opt/node@24/bin:$PATH" npm run build`

Expected: Vite completes and writes `dist/`; only the known chunk-size warning may appear.

Run: `git diff --check`

Expected: no whitespace errors.

- [x] **Step 8: Run browser and export QA**

With production Chromium at 1440x960, 390x844, 360x640, and 844x390:

- Generate every theme in both languages; inspect screenshots and nonzero WebGL pixels.
- Generate the same theme/seed twice and compare JSON structurally and rendered pixels.
- Generate a different seed and confirm the layout changes.
- Start with a saved nonempty project and confirm generation opens replacement protection; verify both Cancel and Confirm/Save-first paths.
- Confirm generated objects support selection, deletion, undo/redo, JSON download/import, local recovery, library open, PNG, and standalone HTML.
- Open the downloaded HTML through `file://` with HTTP(S) blocked; verify zero network requests and a nonempty interactive canvas.

- [x] **Step 9: Commit the feature**

```bash
git add prototype/index.html prototype/studio/generator.js prototype/studio/generator-ui.js \
  prototype/studio/main.js prototype/studio/i18n.js prototype/studio/style.css \
  tests/studio-generator.test.js README.md README.zh-CN.md \
  docs/superpowers/plans/2026-12-07-day-19-generate-planet.md
git commit -m "feat: generate complete editable planets"
```

- [ ] **Step 10: Publish and verify**

Fetch `origin/main`, push normally, wait for exact-SHA `Test and deploy`, compare public `release.json.commit`, and rerun browser smoke checks online. Then update Day 19 progress and its report, commit the records, verify that deployment too, and leave the repository clean and synchronized.
