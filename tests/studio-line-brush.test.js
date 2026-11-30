import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, createStore, parseProject, MAX_OBJECTS } from '../prototype/studio/model.js';
import { BRUSHES } from '../prototype/studio/catalog.js';
import { buildHTML } from '../prototype/studio/export.js';

const DEG = Math.PI / 180;
const at = degrees => [Math.sin(degrees * DEG), 0, Math.cos(degrees * DEG)];
const options = (patch = {}) => ({ type: 'tree', start: at(0), end: at(90), spacing: 18, ...patch });
const distance = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.reduce((sum, n, i) => sum + n * b[i], 0))));

test('line preview returns hand-checked equal short-arc slots without changing project or history', () => {
  const store = createStore(createProject(42));
  assert.equal(typeof store.previewLine, 'function', 'a read-only line preview must exist');
  const before = structuredClone(store.project);
  const preview = store.previewLine(options({ spacing: 30 }));
  assert.equal(preview.requested, 4);
  assert.equal(preview.objects.length, 4);
  assert.equal(preview.blocked, 0); assert.equal(preview.limited, 0);
  assert.ok(Math.abs(preview.arc - Math.PI / 2) < 1e-10);
  const expected = [[0, 0, 1], [0.5, 0, Math.sqrt(3) / 2], [Math.sqrt(3) / 2, 0, 0.5], [1, 0, 0]];
  preview.objects.forEach((o, i) => o.direction.forEach((n, k) => assert.ok(Math.abs(n - expected[i][k]) < 1e-10)));
  preview.objects[0].direction[0] = 99;
  assert.deepEqual(store.project, before); assert.equal(store.canUndo, false); assert.equal(store.active, false);
});

test('all six line brushes keep valid poses and mutual footprints even below requested safe spacing', () => {
  for (const type of Object.keys(BRUSHES)) {
    const store = createStore(createProject(42));
    const preview = store.previewLine(options({ type, spacing: 7 }));
    assert.ok(preview.objects.length > 1);
    assert.equal(preview.requested, preview.objects.length + preview.blocked + preview.limited);
    for (const o of preview.objects) {
      assert.equal(o.type, type); assert.equal(o.scale, 1);
      assert.ok(Math.abs(Math.hypot(...o.direction) - 1) < 1e-10);
      assert.ok(o.heading >= 0 && o.heading <= Math.PI * 2);
      assert.ok(o.id.length <= 64);
      for (const other of preview.objects) if (o !== other) assert.ok(distance(o.direction, other.direction) + 1e-10 >= BRUSHES[type].footprint * 2);
    }
    assert.equal(store.commitLine(options({ type, spacing: 7 })), true);
    assert.deepEqual(parseProject(JSON.stringify(store.project)).objects, preview.objects);
  }
});

test('line interpolation crosses the longitude seam and poles on the shorter arc', () => {
  const store = createStore(createProject());
  const seam = store.previewLine(options({ start: at(170), end: at(-170), spacing: 10 }));
  assert.equal(seam.objects.length, 3);
  assert.ok(seam.objects[1].direction[2] < -0.999999);
  const pole = store.previewLine(options({ start: [0, Math.SQRT1_2, Math.SQRT1_2], end: [0, Math.SQRT1_2, -Math.SQRT1_2], spacing: 30 }));
  assert.equal(pole.objects.length, 4);
  assert.ok(pole.objects.every(o => Math.abs(o.direction[0]) < 1e-10 && o.direction[1] > 0.7));
  const scaled = store.previewLine(options({ start: [0, 0, 2], end: [3, 0, 0], spacing: 30 }));
  assert.equal(scaled.objects.length, 4);
});

test('same seed and line reproduce exact candidates while seed or endpoints change identities', () => {
  const a = createStore(createProject(42)), b = createStore(createProject(42));
  assert.deepEqual(a.previewLine(options()), b.previewLine(options()));
  assert.notDeepEqual(a.previewLine(options()).objects.map(o => o.id), createStore(createProject(43)).previewLine(options()).objects.map(o => o.id));
  assert.notDeepEqual(a.previewLine(options()).objects.map(o => o.id), a.previewLine(options({ end: at(80) })).objects.map(o => o.id));
});

test('invalid type, spacing and ambiguous endpoints fail atomically without canceling active work or redo', () => {
  const store = createStore(createProject());
  store.begin('tree', 0.3, 1); store.sample(at(0)); store.commit(); store.undo();
  const bad = [null, {}, options({ type: 'mixed' }), options({ type: '__proto__' }), options({ spacing: 6 }), options({ spacing: 46 }),
    options({ spacing: 7.5 }), options({ spacing: '18' }), options({ start: null }), options({ start: [0, 0, 0] }),
    options({ start: [0, Infinity, 1] }), options({ start: [0, 0] }), options({ end: at(0.1) }), options({ end: at(180) }), options({ end: at(179.6) })];
  for (const input of bad) {
    const before = structuredClone(store.project);
    for (const method of ['previewLine', 'commitLine']) assert.throws(() => store[method](input), e => ['invalidLine', 'lineAmbiguous'].includes(e.code));
    assert.deepEqual(store.project, before); assert.equal(store.canRedo, true); assert.equal(store.canUndo, false);
  }
  store.begin('tree', 0.3, 1); store.sample(at(0));
  const drawing = structuredClone(store.project);
  assert.throws(() => store.commitLine(options()), e => e.code === 'lineBusy');
  assert.throws(() => store.previewLine(options()), e => e.code === 'lineBusy');
  assert.deepEqual(store.project, drawing); assert.equal(store.active, true); assert.equal(store.canRedo, true);
});

test('confirmed line is one history step; later metadata, undo and redo retain exact poses', () => {
  const store = createStore(createProject());
  const before = structuredClone(store.project.objects);
  const preview = store.previewLine(options());
  assert.equal(store.commitLine(options()), true);
  assert.deepEqual(store.project.objects, preview.objects);
  store.project.name = 'Later name'; store.project.settings.environment = 'desert';
  assert.equal(store.undo(), true); assert.deepEqual(store.project.objects, before); assert.equal(store.canUndo, false);
  assert.equal(store.project.name, 'Later name'); assert.equal(store.project.settings.environment, 'desert');
  store.redo(); assert.deepEqual(store.project.objects, preview.objects);
});

test('locked and unlocked occupants are never moved, duplicate lines are no-ops and redo survives blocked confirmation', () => {
  const doc = createProject();
  doc.objects = [{ id: 'old:locked', type: 'house', direction: at(0), scale: 1.2, heading: 0, locked: true }];
  const store = createStore(doc);
  const preview = store.previewLine(options());
  assert.ok(preview.blocked > 0);
  store.commitLine(options());
  assert.deepEqual(store.project.objects[0], doc.objects[0]);
  assert.equal(store.commitLine(options()), false);
  store.undo(); assert.deepEqual(store.project.objects, doc.objects); assert.equal(store.canRedo, true);
  assert.equal(store.commitLine(options({ start: at(-1), end: at(1) })), false);
  assert.equal(store.canRedo, true);
  store.redo();
  for (const o of store.project.objects.slice(1)) assert.ok(distance(o.direction, doc.objects[0].direction) + 1e-10 >= BRUSHES[o.type].footprint * o.scale + 0.115 * 1.2);
});

test('capacity limits count skipped slots and revalidation never overruns 2000 objects', () => {
  const doc = createProject();
  doc.objects = Array.from({ length: MAX_OBJECTS - 1 }, (_, i) => ({ id: `old:${i}`, type: 'tree', direction: at(180), scale: 1, heading: 0 }));
  const store = createStore(doc);
  const preview = store.previewLine(options({ spacing: 30 }));
  assert.equal(preview.objects.length, 1); assert.equal(preview.limited, 3);
  store.commitLine(options({ spacing: 30 })); assert.equal(store.project.objects.length, MAX_OBJECTS);
  assert.deepEqual(store.project.objects.slice(0, -1), doc.objects);
  assert.equal(store.commitLine(options()), false);
  store.undo(); assert.deepEqual(store.project.objects, doc.objects);
});

test('short nonmultiple arcs keep requested spacing instead of squeezing a final slot', () => {
  const store = createStore(createProject());
  const result = store.previewLine(options({ end: at(40), spacing: 30 }));
  assert.equal(result.objects.length, 2);
  assert.ok(Math.abs(distance(result.objects[0].direction, result.objects[1].direction) - Math.PI / 6) < 1e-10);
  assert.equal(store.previewLine(options({ end: at(1) })).objects.length, 1);
});

test('line poses survive legacy migration, fresh-store editing, JSON and inert standalone HTML', () => {
  for (const version of [1, 2]) {
    const old = createProject(42); old.version = version; delete old.bookmarks; delete old.view.zoom;
    const store = createStore(old);
    store.previewLine(options()); assert.equal(store.project.objects.length, 0);
    store.commitLine(options({ type: 'house', spacing: 30 }));
    const doc = parseProject(JSON.stringify(store.project));
    assert.deepEqual(createStore(doc).project, doc);
    const html = buildHTML(doc, '/* runtime */', 'en');
    const embedded = JSON.parse(html.match(/<script id="planet-data" type="application\/json">(.*?)<\/script>/s)[1]);
    assert.deepEqual(embedded, doc);
    assert.equal(Object.hasOwn(embedded, 'line'), false);
  }
});
