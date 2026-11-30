# Line Arrangement Brush Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preview and confirm one undoable row of a chosen decoration along the shorter spherical arc between two points.

**Architecture:** Add a pure Three.js-backed spherical candidate generator and reuse the store's spatial index for preview and commit. An inline controller owns transient endpoints and preview meshes, never project data. The existing six object types, schema, saves, and offline player remain authoritative.

**Tech Stack:** Node.js 24, JavaScript modules, Three.js, Vite, native controls, Lucide.

**Spec:** `DAILY_PLAN.md` Day 13; `docs/superpowers/specs/2026-11-11-daily-delivery-design.md`; `PRODUCT.md`.

## Global Constraints

- Only the standalone `planet-studio` repository; no blog changes.
- One complete new feature today; earliest overdue item, Day 13. User-approved in-place main and normal release workflow.
- Preserve 2,000 objects, 40 undo steps, 2 MB imports, schemas 1/2 and MIT notices.
- Both locales, keyboard/touch, reduced motion, render failure and pointer cancellation.
- Full tests/build/whitespace, real production desktop/mobile WebGL and downloaded offline HTML verification before publication.

## Design And Approaches

The approved plan already delegates implementation choices without renewed approval.
A line is an arrangement of existing decorations, not a road, terrain edit or new stored type.
Use an Area/Line radio segment for the six single brushes. Mixed ecology remains area-only;
its presets preserve their original meaning. Applying a preset returns to Area.
Line spacing is 7..45 whole degrees, default 18; radius/density do not apply.
The first and second canvas taps choose endpoints; subsequent taps replace the second.
Before the second tap, mouse hover previews it. Confirmation is always explicit.
Keyboard Enter chooses the canvas center; arrow keys can rotate between choices without
discarding the first endpoint. Numeric latitude/longitude fields provide an alternative
for distant, polar and seam-crossing points and allow complete keyboard operation.
The fields update a preview when both endpoints are valid. Confirm adds only fitting objects;
the summary reports fitting, occupied and capacity-limited slots. Cancel/Escape discards it.

Considered: mutating the real store during preview (risks recovery/export leakage), or a
separate drawing mode duplicating the six material tools (crowds the interface). Selected:
an orthogonal shape setting plus separate preview scene objects. This costs one additional
inline control group and keeps area painting/presets unchanged.

Directions are normalized and interpolated by Three.js axis-angle rotation along the
short arc. Reject spans below 0.5 degrees or at/above 179.5 degrees rather than invent
an ambiguous antipodal route. Start is a slot; subsequent slots are exactly one requested
spacing apart, without forcing an uneven final gap. Uniform scale 1 makes spacing predictable;
deterministic per-slot IDs/headings derive from seed, endpoints, type and spacing. Duplicate
IDs, existing occupancy (including locks), mutual footprints and capacity skip slots without
moving existing objects. Commit regenerates against current state; no client-supplied objects.

## Review Focus

- Export/recovery/library must exclude every unconfirmed ghost, including focus changes.
- Distant points across seams/poles use the short arc; antipodal and invalid fields fail atomically.
- Switching tools, opening dialogs, pinching, blur and context loss must not commit a half gesture.
- No-op/occupied/full previews preserve redo; confirmation is one exact history action.
- Mobile reachability and both languages must remain usable with all line fields and long feedback.

### Task 1: Deliver The Complete Line Arrangement Workflow

**Files:** Create `prototype/studio/line-brush.js`, `prototype/studio/line-brush-ui.js`,
`tests/studio-line-brush.test.js`; modify model, scene, main, i18n, index, CSS,
`README.md`, `README.zh-CN.md`; add `docs/daily-reports/day-13.md`, update progress after release.

**Interfaces:**
- `lineCandidates({seed,type,start,end,spacing}) -> {objects,arc}` validates and produces detached candidates; spacing in degrees, arc in radians.
- `store.previewLine(options) -> {objects,requested,blocked,limited,arc}` is read-only; `store.commitLine(options) -> boolean` revalidates and adds a single history action.
- `scene.linePreview(objects,points)` renders transient ghosts and arc with disposable resources, hidden from PNG and presentation.
- `bindLineBrush({store,scene,getLocale,getType,enabled,onStart,onComplete,announce})` returns `active`, `setActive`, `pick`, `hover`, `cancel`, `render`, `rotate` (clear hover only).
- UI calls the store only after validation, never injects preview objects into project or persistence.

- [x] Write unit RED tests: hand-checked 90-degree slots/short arc, all six footprints, poles/seam, normalized finite poses, invalid inputs, deterministic identities, no preview mutation, occupancy/locks/capacity, active-stroke rejection, atomic confirm/no-op redo, undo/redo, legacy JSON/HTML.
- [x] Run missing feature tests and observe expected failures; add browser RED for absent Line control.
- [x] Implement generator and model preview/commit; run full tests to GREEN.
- [x] Implement inline localized workflow, transient scene ghosts/arc, lifecycle hooks, responsive controls and bilingual README.
- [x] Run complete tests/build/whitespace; real Chromium at 1440x960, 390x844, 360x640, 844x390 in both locales, touch/keyboard, confirmation/cancel, distant coordinates, error states, occupancy/locks, navigation/dialog cancellation, recovery/library, actual JSON and offline HTML, PNG ghost exclusion, pixel checks and screenshots. Re-run existing mixed/preset checks as applicable.
- [x] Independent whole-change review; fix important findings with RED/GREEN and complete suite; record decisions. No Critical/Important findings; exact-angle floating-point boundary minor deferred in the report.
- [x] Commit only feature files using authorized identity; fresh fetch and normal main push; await exact-SHA Actions and real online feature checks. Feature 5fc5656, workflow 46345857795, live 134/134.
- [x] Mark only Day 13 published, record actual 2026-11-30 release/evidence, commit report and verify its deployment. Report 280002f, workflow 46346363981, exact live SHA and 34/34 final checks. Owned preview/browser stopped; only this plan workspace removed after task-done passed 153/153 and its ledger was preserved under ignored QA output.
