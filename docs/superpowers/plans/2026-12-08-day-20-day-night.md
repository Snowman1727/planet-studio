# Day and Night Scenes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add coordinated day, dusk, and night scenes that remain clear, editable, save-compatible, and identical in the editor, PNG capture, and offline player.

**Architecture:** Persist a validated `settings.timeOfDay` value in schema 2 with a `day` default. A pure Three.js lighting module owns the three coordinated presets for sky, exposure, key/fill lighting, stars, and cabin windows. The existing scene, project parser, offline export, and reactive UI carry the setting without adding runtime-only state or changing the schema version.

**Tech Stack:** JavaScript, Three.js, Vite, Node.js 24, native HTML radio controls, Playwright.

**Spec:** `DAILY_PLAN.md` Day 20 and `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`.

## Global Constraints

- Support exactly `day`, `dusk`, and `night`; do not add general light-direction controls reserved for Day 21.
- Keep schema versions 1 and 2, all object/history/bookmark limits, MIT licensing, bilingual UI, and offline exports.
- Schema 1 always migrates to `day`. A schema 2 document with the field missing also migrates to `day`; explicit null, empty, unknown, and non-string values are rejected.
- A time-of-day change must preserve objects, camera view, bookmarks, locks, and undo/redo availability.
- PNG export must retain its transparent-alpha behavior in every time-of-day mode.
- Do not modify the author's blog repository.

## Review Focus

- The three presets must be visibly distinct without making night objects indistinguishable.
- Window glow must increase from day through dusk to night.
- Stars must remain subtle by day, become visible at dusk, and be strongest at night.
- Transparent PNG capture must temporarily remove the scene sky and restore it after rendering.
- Offline HTML opened through `file://` must show the saved time of day with zero network access.

---

### Task 1: Persist and Validate Time of Day

**Files:**
- Create: `prototype/studio/time-of-day.js`
- Create: `tests/studio-time-of-day.test.js`
- Modify: `prototype/studio/model.js`

**Interfaces:**

- Produces: `TIME_OF_DAY_IDS: readonly ['day', 'dusk', 'night']`
- Produces: `isTimeOfDay(value) -> boolean`
- Produces: `applyTimeOfDay(value, sceneParts) -> preset`
- Produces: `createProject().settings.timeOfDay === 'day'`
- Consumes: existing schema-1/schema-2 validation and migration.

- [ ] **Step 1: Write failing tests**

Add focused tests for defaults, schema migrations, exact three-mode round trips, invalid-value rejection, coordinated lighting, history/view preservation, bilingual labels, and exact offline embedding.

- [ ] **Step 2: Run the focused tests to verify RED**

Run:

```bash
env PATH="/opt/homebrew/opt/node@24/bin:$PATH" node --test tests/studio-time-of-day.test.js
```

Expected: fail because the time-of-day module and persisted setting do not exist.

- [ ] **Step 3: Implement minimal persistence and lighting**

Create the pure time-of-day module with owner-checked IDs and coordinated sky, exposure, light intensity/tint, star, and window settings. Extend `createProject()` and `parseProject()` with the migration and strict validation rules. Use the preset function in the scene.

- [ ] **Step 4: Verify focused and complete GREEN**

Run the focused test, then `npm test`. All previous tests and the new behavior must pass.

### Task 2: Integrate Editor, Capture, Player, and Copy

**Files:**
- Modify: `prototype/index.html`
- Modify: `prototype/studio/main.js`
- Modify: `prototype/studio/scene.js`
- Modify: `prototype/studio/assets.js`
- Modify: `prototype/studio/i18n.js`
- Modify: `prototype/studio/style.css`
- Modify: `README.md`
- Modify: `README.zh-CN.md`

- [ ] **Step 1: Add the reactive three-mode control**

Add a bilingual day/dusk/night radio group, show the selected mode in the stage status, and persist/refresh changes without touching editor history.

- [ ] **Step 2: Coordinate scene rendering**

Set scene sky, tone-mapping exposure, key/fill light intensities and tints, star visibility, and shared cabin-window emission from the selected preset. Environment palettes remain authoritative for biome colors.

- [ ] **Step 3: Preserve transparent PNG behavior**

Save `scene.background`, force it to `null` for transparent PNG rendering, and restore it in the cleanup path.

- [ ] **Step 4: Update both README languages**

Document the three scenes, persistence, offline behavior, and the fact that directional light control remains a later feature.

### Task 3: Verify and Release

- [ ] **Step 1: Run local release checks**

```bash
env PATH="/opt/homebrew/opt/node@24/bin:$PATH" npm test
env PATH="/opt/homebrew/opt/node@24/bin:$PATH" npm run build
git diff --check
```

- [ ] **Step 2: Run production-browser QA**

At desktop and mobile sizes, verify all three modes produce distinct nonblank WebGL pixels; night window lights are visibly brighter; layout/camera/history are preserved; legacy JSON restores to day; save/import round-trips; undo/redo still work; transparent PNG remains transparent; and downloaded HTML works through `file://` with HTTP(S) blocked and zero requests.

- [ ] **Step 3: Commit, deploy, and verify online**

Commit only Day 20 files with Snowman1727's GitHub noreply identity, push `main` normally, wait for the exact-SHA `Test and deploy` run, compare public `release.json.commit`, and test the live control in a real browser.

- [ ] **Step 4: Publish the daily record**

Only after live acceptance, mark Day 20 published in `docs/daily-progress.json`, add `docs/daily-reports/day-20.md` with dates, SHA, Actions URL, evidence, and test results, commit the record, and confirm its deployment.
