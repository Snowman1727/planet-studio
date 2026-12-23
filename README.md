<div align="center">

# Planet Studio

**Paint a little world. Make it your own.**

A visual 3D planet editor for creating low-poly miniature worlds.<br>
Paint forests, grow a village, and take your planet to the web.

**English** · [简体中文](README.zh-CN.md)

[Try the Editor](https://snowman1727.github.io/planet-studio/) · [Features](#features) · [Get Started](#get-started) · [Export & Embed](#export--embed)

</div>

![Planet Studio editor showing a miniature grassland planet, region brushes, and environment controls](docs/preview.png)

## A World Built With Brushstrokes

Planet Studio turns an empty globe into a world you can shape with a brush.
Instead of placing every tree or cabin by hand, paint a region and let the
editor arrange its objects across the curved surface, with varied sizes,
orientations, and spacing.

Build a snowy woodland, a green retreat, or a desert settlement. Keep your
composition as you switch environments, then export an interactive planet
for a personal website, portfolio, or creative experiment.

## Features

| | What you can create |
| --- | --- |
| **Region brushes** | Paint pine forests, cabins, broadleaf trees, flower patches, rocks, mushrooms and cacti. Adjust brush radius and density to shape each area. New cabins mix a classic cottage, a round hut and a long barn; saved variants stay fixed, and older cabins keep their original shape. |
| **Desert plants** | One cactus brush mixes branching saguaro, flowering barrel and prickly-pear silhouettes. Stable identities preserve each shape through edits, saves and offline exports. |
| **Mixed ecology brush** | Paint pine trees, flowers and rocks together with adjustable relative weights, shared safe spacing and whole-stroke undo. |
| **Brush presets** | Save named brush configurations, reapply radius, density and mix weights, and rename or delete presets across sessions. |
| **Line arrangements** | Preview a row of any single decoration along the short arc between two points. Adjust spacing, confirm once, and undo the entire row. |
| **Ring arrangements** | Choose a spherical center, radius and spacing to preview a closed ring. Confirm once and undo the whole arrangement. |
| **Example templates** | Start from a woodland garden, hillside village, or dune outpost. Every object remains editable. |
| **One-click planets** | Choose forest, village, or desert with an integer seed and generate a complete editable layout. The same theme and seed reproduce the same planet within the current build, different seeds explore new compositions, and a nonempty project is protected by replacement confirmation. |
| **Four environments** | Switch between snow, grassland, desert, and autumn. Terrain colors, vegetation, and lighting change without moving your objects. |
| **Day, dusk and night** | Switch between coordinated daytime, sunset and moonlit scenes. Sky, exposure, key and fill lights, stars and cabin windows change together without moving objects or breaking undo history. |
| **Custom main light** | Adjust light azimuth, elevation and intensity with compact sliders. Custom lighting stays fixed while you change environments or time of day; reset restores the current preset. JSON, PNG and offline HTML preserve the result. |
| **Orbiting clouds** | Add 4–24 low-poly cloud clusters around the planet. Clouds orbit in Preview and standalone HTML, remain still while editing, and stay readable across day, dusk and night. JSON, PNG and offline HTML preserve the setting. |
| **Chimney smoke** | Every cabin variant emits five deterministic puffs that follow its local surface normal. Smoke stays still while editing, animates in Preview and standalone HTML, and freezes when paused or reduced motion is requested. JSON, PNG and offline HTML preserve the setting and effect. |
| **Rain** | Add 24–168 deterministic rain streaks with an intensity slider from 20 to 100. Rain and snowfall are mutually exclusive. Rain stays still while editing, animates in Preview and standalone HTML, and freezes when paused or reduced motion is requested. JSON, PNG and offline HTML preserve the setting and effect. |
| **Background styles** | Choose **Solid**, **Starry**, or **Transparent**. Solid follows the current time-of-day sky; Starry uses a dark sky with visible stars; Transparent exports real alpha. PNG follows the saved background. JSON, drafts, the library, and offline HTML keep the setting. |
| **Custom colors** | Recolor terrain and vegetation, retain your palette across environments, or reset to the current environment defaults. JSON, PNG and offline HTML preserve the result. |
| **Low-poly worlds** | Procedural geometry gives every planet a consistent miniature aesthetic, with snow caps in the snow environment. |
| **Editable projects** | Undo or redo complete strokes, erase regions, recover a local draft, and save or import JSON projects. |
| **Selective eraser** | Clear all objects in an area, or remove only pine trees, cabins, broadleaf trees, flowers, rocks, mushrooms or cacti. Other types stay untouched. |
| **Individual object editing** | Select a decoration, drag it across the globe, or precisely edit its coordinates, heading and size. Safe spacing and one-action undo keep changes controlled. |
| **Object locking** | Protect selected decorations from moving, resizing, deletion and erasing while continuing to paint around them. Locks travel with your project. |
| **Object list** | Filter by type, search IDs and locate decorations on any side of the globe. Paginated results stay responsive with 2,000 objects. |
| **Local library** | Keep multiple planets in your browser. Open, rename, duplicate and delete saved projects, with confirmation before deletion. |
| **Live presentation** | Rotate your planet, preview its animation, and add rain or snow. Motion respects reduced-motion preferences. |
| **Saved views** | Name up to eight camera angles per planet and revisit them in the editor or standalone player. |
| **Portable creations** | Download a 1024/2048 square PNG with the project's solid, starry, or transparent background, or export a self-contained, interactive HTML file for offline use and embedding. |

## Create Your Planet

**Colors** below the environment controls provides native terrain and vegetation
swatches. Vegetation recolors pine/broadleaf foliage, cactus bodies and flower stems, with derived
highlights; petals, snow caps, rocks, mushrooms, buildings and lighting retain their
environment colors. Changes apply to existing and newly painted objects without
moving them. Explicit overrides stay when switching environments; the reset icon
removes both overrides and restores the current environment defaults.
Like environment settings, colors are outside object undo/redo: undoing a stroke
keeps the latest palette. JSON, recovery, library, PNG and standalone HTML retain it.
Legacy files without `settings.colors` keep their original appearance. Overrides
are optional six-digit hex strings under `land` and/or `vegetation`; malformed
maps reject the import rather than silently lose colors. Older editor builds may
discard this optional schema2 field when saving.

Choose **Cactus** to paint three procedural desert-plant forms together, in any
environment. Body colors follow the vegetation palette; spines and flowers retain
their own material roles. Cacti do not receive snow caps. Shape is derived from
the immutable saved ID, so moving, rotating, resizing or reordering a plant never
rerolls it. JSON, drafts, the library, PNG and offline HTML retain the result.
Cactus also works with line/ring arrangements, brush presets, object editing,
locking, the object-list filter and selective erasing. Existing schema1/2 projects
remain unchanged; current schema2 files can include `type: "cactus"`. Older editor
builds do not support this new type and reject those files.

1. **Start with a blank globe, template, or generated planet.** Open the template button in the toolbar to load a forest, village, or desert composition; replacing unsaved work asks for confirmation. You can also start blank and choose snow, grassland, or desert.
2. **Paint the landscape.** Select a brush, adjust its radius and density, and drag across the surface. Use the rotation tool to reach another side.
3. **Refine the composition.** Mix brushes, erase regions, and undo or redo strokes. With the eraser selected, choose **Erase objects** to target all objects or one type. Changing the target cancels an unfinished stroke; a completed stroke undoes as one action. The target is a temporary tool setting, not part of the project. Switching environments preserves the arrangement.

Choose **Day**, **Dusk**, or **Night** below the environment controls to coordinate
the sky, color grading, lighting, stars, and glowing cabin windows. The setting is
saved in JSON and offline HTML, and changing it never moves objects or consumes
undo history. Night keeps enough ambient and key light to inspect terrain.

Use **Orbiting clouds** to show or hide 4–24 cloud clusters. Clouds orbit in
Preview and standalone HTML, but stay still while editing so they cannot block
painting, selection or erasing. The preview pause control and reduced-motion
preference stop their animation. JSON, drafts, the library, PNG and offline HTML
retain `settings.clouds`.

Use **Chimney smoke** to show or hide smoke from cabins. All three cabin
variants emit five looping puffs, including the round hut, which now has a
chimney. Puffs follow each cabin's surface normal and heading. Smoke is static
in the editor and excluded from picking; Preview and standalone HTML animate it
until playback is paused or reduced motion is enabled. Missing
`settings.smoke` values default to enabled, while malformed values reject import.
JSON, drafts, the library, PNG and offline HTML retain the result.

Use **Weather** to enable rain in any environment and set intensity from
**20–100**. Rain and snowfall cannot be enabled together; enabling one disables
the other. Rain is static while editing, does not intercept painting, selection
or erasing, and animates in Preview and standalone HTML until playback is paused
or reduced motion is enabled. JSON, drafts, the library, PNG and offline HTML
retain `settings.rain`.

Choose **Solid**, **Starry**, or **Transparent** under **Background**. Solid
uses the current time-of-day sky; Starry uses a dark sky and visible stars;
Transparent has no scene background and produces real alpha in PNG. The setting
is saved in JSON, drafts, the library, and offline HTML.

Use **Main light** sliders to set azimuth, elevation and intensity. Changes apply
immediately and stay outside object undo/redo. A custom light remains active when
you switch environments or time of day; the reset button restores the current
time-of-day preset. JSON, drafts, the library, PNG and offline HTML retain the
optional `settings.light` override.

Choose **Ecology** to plant pine trees, flowers and rocks in one stroke. The three
sliders are relative weights (default 60:25:15), normalized to percentages. A zero
weight excludes that type; at least one weight must be nonzero. Weights control
candidate probabilities, not exact final counts: footprints and available space
affect the result. The same seed, weights, density and stroke path reproduce the
same layout. Changing a weight cancels an unfinished stroke. Weights last only
for the current session and reset on reload unless saved as a brush preset;
JSON and offline HTML retain the final objects, with no new file format or player requirement.
4. **Save and share.** Save to the local library or download JSON to keep editing later. Export HTML when your planet is ready to display.

### Generate a Complete Planet

Open the magic-wand button in the top toolbar, choose **Forest**, **Village**, or
**Desert**, and enter a seed from **0 to 4,294,967,295**. The generator places a
complete editable scene using the existing brushes and spacing rules. In the
same build, keep the theme and seed to reproduce the exact layout; use the
shuffle button to explore another composition, or enter a known seed to return
to it later. A future brush-algorithm change may produce a different layout from
the same seed.
Replacing any nonempty planet always asks for confirmation, even when that
planet was already saved; the dialog can export a JSON backup first.

The generator itself adds no fields to the project format. Its result is an
ordinary schema-2 project, so object editing, locks, selective erasing, history,
recovery, the local library, JSON, PNG, and offline HTML all behave normally.
Theme and seed controls are transient and are not stored as generator settings.

Choose **Select** to click a decoration and drag it along the surface. A gold
outline marks its footprint. The inline inspector offers latitude, longitude,
heading and size (75–120%); **Apply** commits the fields together, while the
trash button deletes the selection. Each drag, application or deletion is one
undo step. Occupied destinations keep the last safe position, and dragging
off the globe never lifts the object into space. Escape, navigation or a
cancelled gesture restores an unfinished drag. Position, heading and size
survive JSON, drafts, library saves and offline HTML; selection is editor-only.
Unchanged fields preserve their full saved precision. Rotating or shrinking
pre-existing overlapping objects does not require moving them first.

Check **Lock object** in the selection inspector to protect a decoration.
Locked objects remain selectable, but their transform and delete controls are
disabled; erasers skip them and brushes still respect their footprint.
Uncheck to edit again. Each lock or unlock is one undo step; undo/redo intentionally
restores earlier lock states. Locks persist through JSON, recovery, library saves
and offline HTML. Older projects default to unlocked. Use the current editor to
retain locks when re-saving; older editor builds may discard this optional field.

Open **Object list** beside the saved-view button to filter by type and search
part of an ID (case-insensitive). Select a row to bring that decoration forward
and open its editing controls, including locked or previously hidden objects.
Pages contain up to 24 entries. Search and selection are temporary; locating
saves only the camera view, preserves zoom and never changes object history.
Near the poles, the existing pitch limit can leave the anchor slightly off-center.
Starting or opening another project still replaces the whole project.

The editor adapts to desktop and mobile screens. On phones, scroll the bottom
tool panel to reach all brushes and environment settings.

### Arrange a Ring

Choose a single-decoration brush and **Arrangement → Ring**. Tap the globe to
choose a center, or enter its latitude/longitude. Mouse hover previews an
unselected center but never places objects. Adjust **Radius** (5–75 degrees)
and **Spacing** (7–45 degrees), then choose **Place ring**.

Spacing is the minimum angular separation between neighboring positions on
the globe. Positions are distributed evenly around the circle, including the
closing gap. If fewer than three positions fit, increase radius or reduce
spacing. Occupied footprints (including locked objects), duplicate positions
and capacity-limited slots are skipped and counted; the result may be a partial
ring. Nothing moves existing objects. Each confirmation is one undo/redo step.

Enter while the canvas is focused chooses its center point; arrow keys rotate
without losing the chosen center. Numeric fields and confirmation also support
keyboard-only operation. Cancel/Escape, pinch/wheel, tool or project actions and
window blur discard unconfirmed rings. Ring settings are temporary; JSON,
recovery, library and offline HTML keep only confirmed objects. Presets still
apply Area settings, and mixed ecology remains area-only.

### Arrange a Row

Select one of the six single-decoration brushes and switch **Arrangement** to
**Line**. Tap a start and end on the globe, or enter their latitude/longitude.
Mouse movement previews the second point before the second tap. Adjust spacing
(7–45 degrees) and choose **Place row**; nothing is saved until confirmation.
The translucent preview reports ready, occupied and capacity-limited slots.
Existing objects, including locked ones, never move. Each confirmed row undoes
and redoes as one action. Escape or the cancel button discards the preview.

The line follows the shorter spherical arc, including across poles or the date
line. Endpoint angles must be at least 0.5 and less than 179.5 degrees. Slots
start at the first point with the requested spacing; the end is not forced into
an uneven final gap. Objects use scale 1 and skip any unsafe footprint, duplicate
or full-capacity slot. Tiny or obstructed rows may place fewer objects.
Keyboard users can enter both coordinates, or focus the globe and press Enter
for each endpoint, using arrow keys to rotate between choices. Pinch/wheel,
tool changes, project actions and losing window focus cancel pending rows.
Line settings are temporary; JSON, recovery, the library and offline HTML keep
only confirmed objects. Ecology is area-only, and applying a brush preset returns
to Area without changing existing objects. This is not a road or terrain tool.

### Reuse a Brush

Open **Brush presets** below the tool grid to save the current painting brush,
radius, density and all three raw mix weights under a unique name. Apply a row
to restore its controls; rename or delete it with the adjacent buttons. Deleting
requires confirmation. Opening the manager cancels unfinished work and exits
preview; applying changes only the brush, not completed objects or undo history.
Select, erase and rotate tools can manage/apply presets but cannot save new ones.

Keep up to **24 presets**, each with a **1–40 character** case-insensitively
unique name. Radius is 7–35 degrees, density 10–100% in 5-point steps, and at
least one mix weight must be nonzero. The collection is limited to 64 KiB.
Presets belong to this browser and site, separate from drafts and the local
project library. They are not included in JSON or HTML and do not sync across
devices; clearing site data removes them. Completed painted objects still
export normally. Writes require Web Locks over HTTPS or localhost. Invalid,
full, unavailable or concurrently changed storage produces an explicit error
without overwriting existing entries. When 3D rendering fails, existing
presets can still be renamed or deleted, but cannot be saved or applied.

## Get Started

Use **Node.js 24 or newer** and a browser with **WebGL 2** support.

```sh
git clone https://github.com/Snowman1727/planet-studio.git
cd planet-studio
npm ci
npm run dev
```

Open the local address printed in your terminal to enter the editor.
Switch between English and Simplified Chinese in the editor toolbar. Your
language preference is remembered locally, and exported HTML uses the selected
language. Switching languages never changes your planet or its name.

## Export & Embed

### Keep an Editable Copy

Save your planet as **JSON** to preserve its objects, positions, orientations,
sizes, environment, time of day, background, weather, orbiting clouds, chimney smoke,
current view, and saved views. Import it to continue working later.

The library button opens your local projects. **Save project** updates the
entry opened in this session; **Save as new** creates an independent project.
Library saves are explicit, separate from the automatic recovery draft.
After reloading, the recovered draft saves as a new entry rather than
silently overwriting an existing project. Renaming or deleting a saved entry
does not discard unsaved canvas edits.

The library and draft belong to this browser and site, not an account.
Clearing site data removes them; private browsing or storage limits can prevent
saving. Failures leave existing entries intact and show a backup warning.
Download JSON for projects you want to keep or move to another device.
Library writes use Web Locks to prevent cross-tab lost updates, and require
a supporting browser over HTTPS or localhost. Without safe locking, projects
can still be opened and exported as JSON, but library writes are refused.

### Take Your World to the Web

Export **HTML** for a self-contained viewer with scene data and the Three.js
runtime included. Open the file offline, or upload it alongside your website
and embed it:

```html
<iframe
  src="./my-planet.html"
  title="My miniature planet"
  loading="lazy"
  style="width:100%;height:500px;border:0"
></iframe>
```

Point `src` at the actual location of your exported file. The export dialog
also generates embed code from a file path you provide.

The viewer does not load a CDN or contact the editor server. Your host page
must allow iframes; strict content security policies may also need to allow
the exported file's inline scripts. HTML is a presentation file, not a
replacement for an editable JSON project.
If the project has saved views, the viewer offers a menu to jump between them.
Rain, orbiting clouds and chimney smoke keep moving in the viewer; its playback
button pauses all preview animation.

### Save a Picture

Choose **PNG** in the export dialog, select **1024 × 1024** or **2048 × 2048**,
and download a snapshot. The image follows the saved project background:
**Solid** uses the current time-of-day sky, **Starry** includes the dark sky and
stars, and **Transparent** preserves real alpha. The image uses the displayed
orientation and fits the whole planet, decorations, visible rain, orbiting
clouds and chimney smoke inside the square. Editor controls and brush outlines
are excluded; snowfall is excluded.
Exporting does not change your composition, saved view or undo history.

## Controls

| Action | Control |
| --- | --- |
| Paint or erase | Drag on the globe with the selected brush |
| Open example templates | Click the template icon in the top toolbar, then choose a world |
| Generate a complete planet | Click the magic-wand icon in the top toolbar, choose a theme and seed, then generate |
| Manage local projects | Open the library icon in the top toolbar |
| Save / apply brush presets | Open Brush presets below the tool grid |
| Rotate | Select the rotation tool, then drag |
| Rotate with the keyboard | Arrow keys while the canvas is focused |
| Select / move a decoration | Select tool, then click / drag the decoration |
| Keyboard object editing | In Select mode, Enter picks the object at the canvas center; Tab to the coordinate, heading and size fields, then Apply |
| Delete selected decoration | Trash button, or Delete / Backspace while the canvas is focused in Select mode |
| Show or hide rain / snowfall | Toggle **Weather** controls below the environment controls |
| Show or hide orbiting clouds | Toggle **Show clouds** below the time-of-day controls |
| Show or hide chimney smoke | Toggle **Show chimney smoke** below the cloud controls |
| Change background | Choose **Solid**, **Starry**, or **Transparent** in the **Background** controls |
| Zoom | Wheel over the canvas, pinch with two fingers, or use the zoom buttons |
| Keyboard zoom / reset | + / - / 0 while the canvas is focused; click the percentage to reset |
| Save and revisit views | Open the bookmark button beside Preview, name the current view, then select or delete it |
| Stamp a brush | Enter while the canvas is focused in a brush mode |
| Cancel the current stroke or object drag | Escape |
| Undo | Cmd/Ctrl + Z |
| Redo | Cmd/Ctrl + Shift + Z |

Undo and redo shortcuts apply outside text inputs.

Zoom ranges from **65% to 180%** and is saved in JSON, local drafts and HTML
players. Starting a pinch or wheel gesture cancels an unfinished brush stroke;
lifting one finger after pinching does not resume painting. Zoom does not add
undo steps. PNG export still fits the whole planet, regardless of editor zoom.
Each project can store up to **eight** named views. They include both orientation
and zoom, survive JSON and local draft recovery, and do not use undo steps.

## Development

Built with **JavaScript**, **Three.js**, **Vite**, and **Lucide**, with
**Sora** typography. Planets and decorations are generated in code.

```sh
npm test          # Model, geometry, compatibility, and export safety tests
npm run build    # Build the editor and standalone export runtime
npm run preview  # Preview the production build locally
```

Build output is written to `dist/`. Relative asset paths support static
hosting at a domain root or in a subdirectory. Three.js and the standalone
export runtime produce a large bundle, so builds may report a chunk-size warning.

### Project Structure

```text
prototype/
  index.html           Editor entry
  vite.config.js       Build and standalone player bundling
  studio/
    catalog.js         Brush footprints and environment palettes
    assets.js          Procedural decoration geometry
    background.js      Solid, starry, and transparent scene backgrounds
    clouds.js          Deterministic orbiting-cloud layout and validation
    smoke.js           Deterministic chimney-smoke layout and animation rules
    rain.js            Deterministic rain layout and animation rules
    model.js           Placement, validation, and stroke history
    object-edit.js     Spherical dragging and geographic edit fields
    object-inspector.js Single-object selection and numeric editing
    scene.js           Shared editor and player renderer
    main.js            Editor interaction and draft recovery
    player.js          Standalone viewer interaction
    export.js          HTML export and embed code
    style.css          Responsive editor styles
tests/                 Model, geometry, and export tests
```

## Scope & Compatibility

- Up to **2,000 objects**, **40 undo steps**, and **2 MB** per JSON import.
- Environments apply to the whole planet, not individually painted biomes.
- Terrain sculpting, roads, rivers, and custom model imports are not implemented.
- Remote project sync across accounts or devices and multiplayer editing are not included.
- Projects are saved as schema version **2**. Version **1** projects import
  as snow worlds while retaining their objects and view; older editors cannot
  read the new format.
- `view.zoom` is an optional schema 2 field. Older schema 1/2 files without it
  open at 100%; explicit invalid values are rejected. Older schema 2 editors
  may discard zoom when saving.
- `bookmarks` is an optional schema 2 list. Older schema 1/2 files open with an
  empty list; invalid names, camera values or over-eight lists are rejected.
- One-click generation adds no project fields. Generated output remains an
  ordinary schema 2 planet; the theme, seed, and generator form state are not
  stored. The same theme and seed reproduce the exact object layout within the
  same build; future brush-algorithm changes may alter generated results.
- Snowfall preferences are preserved across environments and take effect
  when returning to snow.
- `settings.background` is optional in schema 2. Missing values open as
  `solid`; invalid values are rejected. Older schema 2 editors may discard it
  when saving.
- `settings.rain` is optional in schema 2. Missing values open as disabled
  rain at intensity 60; invalid values and projects with rain and snowfall
  both enabled are rejected.

## Contributing

Bug reports, ideas, and pull requests are welcome. For bug reports, include
your browser, reproduction steps, and, when possible, a minimal JSON project
with any private content removed.

For larger changes, open an issue first to discuss the approach. Preserve
existing project compatibility, deterministic placement, and offline exports,
and run the tests and production build before submitting a pull request.

### Daily Feature Roadmap

See the [30-day feature plan](DAILY_PLAN.md) for the planned daily additions
and acceptance criteria. [Delivery progress](docs/daily-progress.json) tracks
what has actually shipped. Planned features are not current capabilities.

## License

[MIT](LICENSE) · Copyright (c) 2026 Snowman1727.

Third-party dependencies and fonts retain their respective licenses.
Exported HTML includes the Planet Studio and Three.js MIT notices.
