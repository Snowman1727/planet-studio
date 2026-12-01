# Ring Arrangement Brush Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execute inline. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preview and confirm an evenly closed ring of decorations around a chosen spherical center.

**Architecture:** Add a Three.js Vector3 small-circle candidate generator and use the existing spatial occupancy filter for both line and ring previews. A separate inline controller owns the transient ring state; confirmed objects use the existing schema and offline player.

**Tech Stack:** Node.js 24, JavaScript modules, Three.js, Vite, Lucide, native form controls.

**Spec:** `DAILY_PLAN.md` Day14; `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`; `PRODUCT.md`. The approved daily contract delegates technical design and in-place main release without renewed approval.

## Global Constraints

- Only `/Users/doufu/Documents/ChatGPT/planet-studio`; never modify the blog.
- Actual day 2026-12-01 Asia/Shanghai: only Day14, the earliest overdue incomplete feature.
- Preserve schemas 1/2, 2,000 objects, 40 history steps, 2 MB imports and MIT notices.
- Both languages, keyboard/touch, reduced motion, render failures and canceled gestures.
- Fresh fetch, normal authorized main push; exact-SHA Actions and online browser acceptance before published.

## Design And Approaches

Keep the established arrangement segment and add Ring beside Area/Line for the six single types.
Mixed ecology stays area-only; applying any preset returns to Area. A click/tap or canvas Enter
chooses the center. Hover previews an unselected center but cannot confirm it. Latitude and
longitude fields provide complete keyboard access and exact polar/seam centers.
Radius is 5..75 whole degrees, default30; spacing is 7..45 whole degrees, default18.
Spacing means minimum angular center-to-center separation along the globe, not longitude.
Use a normalized center plus an orthonormal tangent basis and the Vector3 small-circle formula.
Derive the largest regular polygon whose neighboring great-circle separation is at least
the requested spacing. Distribute all gaps equally, including the seam; refuse fewer than
three slots with a localized reduce-spacing/increase-radius error. Scale1 and deterministic
IDs/headings match the existing arrangement conventions.

Considered a planar world-space ring (does not remain on the sphere), extending stored schemas
(unnecessary for confirmed ordinary objects), and a transient small circle. Choose the last:
it preserves editing, save/export and undo contracts with no new dependency or player code.
The cost is that radius, spacing and center are temporary tool settings, not saved presets.

Preview shows real translucent objects, a closed surface outline and a center marker without
mutating the project/recovery. The shared spatial filter skips locked/unlocked occupancy,
mutual footprints, duplicates and capacity; summary reports counts. Confirm revalidates and
adds one undo step; a no-op preserves redo. Cancel/Escape, navigation, tool/preset/project
changes, dialogs, pinch, pointer cancellation and window blur discard unconfirmed work.
Canvas-to-form focus and arrow rotation retain the chosen center. No roads, terrain or edits
to Day13's deferred angle threshold are part of this feature.

## Review Focus

- A closed ring's last-to-first pair must honor spacing/footprints like all other neighbors.
- Poles and centers across the longitude seam must remain normalized, finite and deterministic.
- Area/Line/Ring switches and all navigation lifecycle paths must not leak or commit ghosts.
- Invalid radius/spacing, all blocked or full rings must leave objects/history/redo unchanged.
- Mobile controls, both locales, focus transfer and render failure must remain usable.

### Task 1: Deliver The Complete Ring Workflow

**Files:** Create `prototype/studio/ring-brush.js`, `prototype/studio/ring-brush-ui.js`,
`tests/studio-ring-brush.test.js`; modify model, main, scene, i18n, index, CSS and both READMEs.
Add Day14 report; update only Day14 progress after release.

**Interfaces:**
- `ringCandidates({seed,type,center,radius,spacing}) -> {objects,points,radius}`; angles in degrees at input, radius radians at output.
- `store.previewRing(options) -> {objects,points,requested,blocked,limited,radius}` read-only; `store.commitRing(options) -> boolean` atomic.
- `scene.linePreview(objects,points,markers?)` reuses disposable ghost rendering; optional direction markers allow one center marker and a closed ring.
- `bindRingBrush(...)` mirrors the line controller's `active/setActive/pick/hover/rotate/cancel/render` contract.

- [x] Write unit tests for a hand-checked 12-slot latitude60 ring (radius30, spacing14), closed equal gaps, all six footprints, both poles/seam, deterministic seeds, strict validation, read-only preview, occupancy/locks/capacity, no-op redo, 40-step history and legacy JSON/HTML. Observe missing API RED.
- [x] Add actual browser RED for absent Ring control. Implement generator/shared filtering/controller and lifecycle integration. Full `npm test` expected all pass including existing line tests. Actual 163/163 green.
- [x] Update bilingual UI/README; run full tests, `npm run build`, `git diff --check`. Expected green, only existing bundle warning. All passed.
- [x] Real production Chromium: both languages at 1440x960,390x844,360x640,844x390; all six types, numeric/pointer/touch/keyboard center, preview pixels/read-only, spacing/radius validation, locks/capacity, switches/cancel/pinch/blur/dialogs, exact undo/redo/recovery/library/JSON, downloaded PNG and network-blocked offline HTML. Re-run Day13 line and existing presets. Actual 127 ring +5 real gestures +128 line +118 presets +9 environments =387/387; zero errors, pixels/screens personally inspected.
- [x] Independent whole-change review; no Critical/Important/Minor findings or declined judgements; independent163/163 and9,424 geometry configurations passed, all rulings accepted.
- [x] Commit feature using authorized noreply identity; fresh fetch/normal push, exact feature-SHA Actions46553014137 all green and online142/142. Only then mark Day14 published, actual date2026-12-01.
- [x] Commit evidence/progress report be18713 and verify its deployment46553555562, final exact-SHA34/34 smoke. Owned preview stopped (5189 has no listener), QA browser closed. Preserve QA evidence and remove only this plan workspace at completion; verify the documentation-only closeout deployment once more.
