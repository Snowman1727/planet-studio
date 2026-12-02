# Custom Colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Customize terrain and vegetation colors without moving the world, with environment-default reset and consistent JSON/offline rendering.

**Architecture:** Add optional schema2 `settings.colors` partial overrides `{land, vegetation}` using validated six-digit sRGB hex strings. A shared Three.js palette resolver supplies terrain shading and foliage highlights in editor and offline player. Native color swatches and a reset icon live below the environment controls.

**Tech Stack:** Existing Node24, JavaScript, Three.js, Vite, Lucide, native inputs.

**Spec:** `DAILY_PLAN.md` Day15; `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`; `PRODUCT.md`.

## Global Constraints

- Only `/Users/doufu/Documents/ChatGPT/planet-studio`; never edit the blog.
- Actual date2026-12-02 Asia/Shanghai; only earliest incomplete Day15 today.
- Preserve schema1/2, 2,000 objects, 40 history steps, 2MB imports, MIT and both languages.
- Approved inline/in-place main implementation, normal push and Pages release; no renewed design/worktree approval.
- All local tests/build/browser acceptance before feature commit/push; exact-SHA deployment and online acceptance before published.

## Design And Approaches

Choose project-level partial overrides, not per-object materials (unnecessary schema/instancing complexity)
or editor-only theme preferences (would break exported appearance). Missing overrides retain exact existing
environment colors; explicit malformed overrides reject the entire import, never silently discard colors.
Normalize hex to lowercase. Empty override maps canonicalize to absence. Environment switching retains
explicit overrides and changes all other environment properties; reset removes both overrides and restores
the *current* environment defaults. Old JSON1/2 migrates without an added field or visual change.

Land override derives a darker shade; vegetation override recolors pine/broadleaf foliage and flower stems,
deriving lighter tips. Snow caps, flowers, rocks, mushrooms, buildings and lighting retain environment values.
All supported colors including black/white are valid. Geometry/noise/object transforms are independent of colors.
Match established environment settings: palette edits are immediate project settings, not object-history
actions; later object undo/redo preserves them. Cancel unfinished gestures/previews before changing colors.
Changing palette rebuilds terrain colors only when its values change, and reuses existing material instances.
No new dependency or schema version.

## Review Focus

- Shared material updates must reach existing/new objects, ghosts, PNG and standalone HTML, not only controls.
- Default/reset/import/replace must remove stale colors without mutating shared environment definitions.
- Dark/bright colors, prototype keys and malformed imported color maps must be handled explicitly.
- Native color edits must cancel pending strokes/arrangements and retain committed layouts, locks and redo.
- Bilingual narrow mobile controls and WebGL failure must remain accessible and honest.

### Task 1: Deliver Custom Colors End To End

**Files:** Create `prototype/studio/colors.js`, `tests/studio-colors.test.js`; modify model, scene, main,
index, CSS, i18n, both READMEs. Add Day15 report and update only Day15 progress after online acceptance.

**Interfaces:**
- `colorOverrides(value) -> {land?,vegetation?}` validates an explicitly supplied override map.
- `resolvePalette(settings) -> environment palette` derives colors with Three.Color; never mutates inputs.
- `store.setColor(role,value) -> boolean`, `store.resetColors() -> boolean`: validate, cancel active stroke,
  mutate only settings, no new history action.
- `settings.colors` optional, values `/^#[0-9a-fA-F]{6}$/`, keys land/vegetation only.

- [x] Write failing tests: legacy/defaults; malformed explicit maps; partial normalized roundtrip; mutable input isolation; black/white derived shading; preserved environment lights/nonfoliage; exact object/locks/view/history; canceled transient stroke; reset current environment; actual HTML data/JSON and library roundtrip. Actual10/10 missing API/color loss RED.
- [x] Implement model/palette/render integration plus native color controls and bilingual copy. Full `npm test`173/173 GREEN.
- [x] Update bilingual README. Run `npm test`, `npm run build`, `git diff --check`, all pass (existing bundle warning only).
- [x] Real production Chromium in zh/en at1440x960,390x844,360x640,844x390: color input, keyboard focus, reset, three environments, existing/new objects/ghosts, exact data/locks/history, library/recovery/JSON1/2, actual downloaded PNG and offline HTML with HTTP blocked, WebGL failure backup. Inspected screenshots/pixels, zero errors. Actual99 colors +127 Ring +128 Line +10 reset/import/library =364/364.
- [x] Independent whole-range review: no Critical/Important/Minor findings or declined judgments; all three rulings accepted, independent173/173. No fixes required.
- [x] Authorized noreply feature41a9b4c, fresh fetch, normal push, exact-SHA Actions46787648895/public marker/live browser110/110. Only then record published actual2026-12-02 and evidence.
- [x] Release records a6478f3 deployed via successful Actions46788367137; public exactSHA and fresh live26/26 verified. Local preview stopped.
