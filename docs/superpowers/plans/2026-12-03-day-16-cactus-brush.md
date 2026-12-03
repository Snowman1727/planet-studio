# Cactus Brush Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Paint desert plants with three recognizable procedural silhouettes, editable and portable across all environments.

**Architecture:** Add a `cactus` catalog type with conservative angular footprint0.085 and10000 deterministic candidates. Derive one of three stable asset keys from the saved object ID, not orientation or array index, so edits/deletion never change a plant's shape. Partition instanced meshes and picking IDs by asset key; share the same partition logic with arrangement ghosts and offline player.

**Tech Stack:** Existing Node24, Three.js, Vite, Lucide, JavaScript.

**Spec:** `DAILY_PLAN.md` Day16 and `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`.

## Global Constraints

- Work only in `/Users/doufu/Documents/ChatGPT/planet-studio`, never the blog.
- Actual date2026-12-03 Asia/Shanghai; earliest incomplete Day16 only.
- Approved inline/in-place main daily implementation, tests, normal push and Pages.
- Preserve schema1/2,2000objects,40history,2MBimports,MIT,bilingual UI/README.
- No dependency/schema bump, no altered legacy shapes, no terrain/Day17 work.
- Full local acceptance before committing feature; exact-SHA deployment and live acceptance before published.

## Design

Choose generated low-poly parts over loaded models (unneeded assets/dependencies) or separate plant brush types (unnecessary user controls). A single Cactus brush mixes branching saguaro, rounded barrel with flower, and prickly pear with flattened pads. Shapes stay below0.7high and within0.17horizontal radius. Reuse leaf/leafTip for cactus bodies so environment and custom vegetation palettes work; cream spines and colored flowers remain role-specific. No new snow-cap behavior. Existing types retain exact asset keys and geometry.

Saved IDs are already immutable and preserved by JSON/history/library/HTML. A version-stable FNV hash modulo3 determines the cactus silhouette without adding fields; changing an ID intentionally creates a new identity/shape. Older editor builds reject the new type rather than silently losing it.

Extend existing brush button, counts, selective eraser, object filter, brush presets and automatic line/ring support. Use existing Lucide Sprout icon and compact grid. No new explanatory UI text.

## Review Focus

- Mixed cactus instances must draw exactly one silhouette each; picking must return the right ID after deletion/reordering.
- Preview ghosts, PNG, editor and actual offline player must use the identical variant partition.
- All variants must fit conservative placement bounds at maximum scale; locked neighbors remain protected.
- Legacy projects and six existing types must retain exact layout and appearance; invalid new-type schema1 documents reject.
- Bilingual mobile controls, filters, counts, presets and render-failure backup must remain functional.

### Task 1: Deliver Cactus Brush End To End

**Files:** Modify `catalog.js`, `assets.js`, `scene.js`, `brush-presets.js`, `main.js`, `i18n.js`, `style.css`, `prototype/index.html`, both READMEs. Add `tests/studio-cactus.test.js`, Day16 report and progress after online acceptance.

**Interfaces:** `assetKey(object) -> string`: legacy type unchanged; cactus gets `cactus:0|1|2` from stable ID. Asset parts expose `key` for matching instances and ghosts. Project objects remain `{id,type,direction,scale,heading,locked?}`.

- [x] New8/8 RED: missing cactus brush/recipe/assetKey/preset and schema2 rejection. Includes generation, safe geometry, identity, occupancy, editing/history, compatibility, persistence and arrangements.
- [x] Implement catalog/assets/renderer/UI integration; model/main already catalog-driven. Full181/181 GREEN, unchanged173baseline.
- [x] Bilingual README/report; full tests, build, whitespace PASS, existing bundle warning only.
- [x] Actual production Chromium both languages/four dimensions; new101+extra12+capacity9+colors99+ring127+line128=476/476. Mouse/touch/keyboard, precise picking, geometry/pixels, locks/erase/history/presets, recovery/library/import, downloaded JSON/PNG/offline HTML with zeroHTTP and exactRGB match. Inspected screenshots, zero errors.
- [x] One fresh whole-range independent review; no Critical/Important, fixed-ID mapping fixture Minor deferred and documented. All three rulings accepted, no declined judgments.
- [x] Noreply feature commit and normal push after fresh fetch; exactSHA Actions/marker and online114/114. Published records committed and deployed as5d2426e; exactSHA bilingual desktop/mobile realbrowser26/26 passed. Owned preview stopped,5189 has no listener. Final documentation-only closeout deployment and QA browser cleanup retained in ignored verification logs.
