# Autumn Environment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a complete autumn environment with its own terrain, vegetation, and lighting while preserving object layout and exports.

**Architecture:** Add `autumn` to the existing frozen environment catalog and environment radio grid. Reuse `resolvePalette`, scene lighting, snow-cap hiding, project validation, recovery, library, PNG, and standalone HTML paths without a schema or dependency change.

**Tech Stack:** Existing Node24, Three.js, Vite, JavaScript.

**Spec:** `DAILY_PLAN.md` Day17 and `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`.

## Global Constraints

- Work only in `/Users/doufu/Documents/ChatGPT/planet-studio`, never the blog.
- Actual date2026-12-04 Asia/Shanghai; earliest incomplete Day17 only.
- Approved inline/in-place main daily implementation, tests, normal push and Pages.
- Preserve schema1/2,2000objects,40history,2MBimports,MIT,bilingual UI/README.
- No dependency/schema bump, no moved objects, no Day18 building variants.
- Full local acceptance before committing feature; exact-SHA deployment and live acceptance before published.

## Design

Choose one catalog environment over a temporary visual filter or a separate saved appearance field. Autumn uses russet terrain `0xb56a42`/`0x6d3f35`, warm ambient `0xffe2c2`, ground light `0x3d2d35`, sunlight `0xffd3a0`, rim `0xe39a72`, pine/leaf `0x8a5a32`, tips `0xd08a45`, rock `0x8d7468`, petals `0xe07a55`/`0xc96b78`, and mushroom `0xd46b4e`. Snow caps remain snow-only. Existing snow/grass/desert values stay exact. Custom land/vegetation overrides continue to replace only those roles and persist across environment changes. Unknown environments still reject schema2 imports.

## Review Focus

- Switching among all four environments must preserve object IDs, poses, locks, views and undo history.
- Autumn must change real terrain, vegetation and light colors in editor, PNG and offline HTML, while snow caps stay hidden.
- Custom colors must override autumn terrain/vegetation and reset exactly to autumn defaults.
- Legacy schema1/2 projects and templates must remain valid; schema2 `autumn` must round-trip and unknown names must reject.
- Bilingual desktop/mobile controls, keyboard selection, recovery and render-failure backup must remain functional.

### Task 1: Deliver Autumn Environment End To End

**Files:** Modify `catalog.js`, `index.html`, `style.css`, `i18n.js`, `main.js` only if its environment controls are not catalog-driven, both READMEs. Add `tests/studio-autumn.test.js`, Day17 report and progress after online acceptance.

**Interfaces:** `ENVIRONMENTS.autumn` uses the existing palette fields. Project settings remain `{environment,snow,autoRotate,colors?}`. Autumn value is the literal string `autumn`.

- [x] New real tests RED: missing autumn palette and schema2 rejection. Then catalog, four-column control, bilingual label and mobile two-row grid. Full 185/185 GREEN, unchanged 181 baseline.
- [x] Bilingual READMEs. Full tests, build and whitespace PASS.
- [x] Production Chromium both languages and four viewports: 35/35. Layout, russet pixels, snow-cap difference, exact frame restore, custom color/reset, legacy import, downloaded JSON and offline HTML with zero HTTP. Inspected zh-CN 1440 and en 360. Zero console errors.
- [ ] One fresh whole-range independent review; grade findings by user effect, one TDD fix pass for Important/Critical, ledger minors/rulings.
- [ ] Noreply commit, fresh fetch, normal push; exactSHA Actions/marker and real online acceptance. Then record actual date/commit/workflow and published; commit records, confirm their deployment and exactSHA browser smoke. Stop owned preview and close QA browser.
