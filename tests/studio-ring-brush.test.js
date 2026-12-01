import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, createStore, parseProject, MAX_OBJECTS } from '../prototype/studio/model.js';
import { BRUSHES } from '../prototype/studio/catalog.js';
import { buildHTML } from '../prototype/studio/export.js';

const DEG = Math.PI / 180;
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
const options = patch => ({ type: 'tree', center: [0, 1, 0], radius: 30, spacing: 14, ...patch });
const storeFor = () => createStore(createProject(42));

// Catches a planar ring, uneven closing gap, or preview mutation.
test('ring preview makes twelve hand-checked latitude60 slots and a closed readonly outline', () => {
  const store = storeFor();
  assert.equal(typeof store.previewRing, 'function', 'a readonly ring preview must exist');
  const before = structuredClone(store.project);
  const result = store.previewRing(options());
  assert.equal(result.requested, 12); assert.equal(result.objects.length, 12);
  assert.equal(result.blocked, 0); assert.equal(result.limited, 0);
  assert.ok(Math.abs(result.radius - Math.PI / 6) < 1e-12);
  for (const object of result.objects) {
    assert.ok(Math.abs(object.direction[1] - Math.sqrt(3) / 2) < 1e-12);
    assert.ok(Math.abs(Math.hypot(object.direction[0], object.direction[2]) - 0.5) < 1e-12);
  }
  const gaps = result.objects.map((o, i, list) => angle(o.direction, list[(i + 1) % list.length].direction));
  assert.ok(gaps.every(gap => gap >= 14 * DEG && Math.abs(gap - gaps[0]) < 1e-10));
  assert.deepEqual(result.points[0], result.points.at(-1));
  result.objects[0].direction[0] = 99;
  assert.deepEqual(store.project, before); assert.equal(store.canUndo, false); assert.equal(store.active, false);
});

// Catches filtering only sequential neighbors but ignoring the closing footprint.
test('all six ring types respect every mutual footprint including the seam', () => {
  for (const type of Object.keys(BRUSHES)) {
    const store = storeFor();
    const result = store.previewRing(options({ type, radius: 15, spacing: 7 }));
    assert.ok(result.objects.length >= 3);
    assert.equal(result.requested, result.objects.length + result.blocked + result.limited);
    for (const object of result.objects) {
      assert.equal(object.type, type); assert.equal(object.scale, 1);
      assert.ok(object.id.length <= 64 && /^[\w:-]+$/.test(object.id));
      assert.ok(Math.abs(Math.hypot(...object.direction) - 1) < 1e-12);
      assert.ok(object.heading >= 0 && object.heading < Math.PI * 2);
      for (const other of result.objects) if (object !== other) {
        assert.ok(angle(object.direction, other.direction) + 1e-10 >= 2 * BRUSHES[type].footprint);
      }
    }
    store.commitRing(options({ type, radius: 15, spacing: 7 }));
    assert.deepEqual(parseProject(JSON.stringify(store.project)).objects, result.objects);
  }
});

test('rings stay spherical at both poles and across longitude seam without singularities', () => {
  const store = storeFor();
  for (const center of [[0, 1, 0], [0, -1, 0], [0, 0, -1], [0.00001, 0.9, -0.00001], [0, 3, 0]]) {
    const unit = center.map(n => n / Math.hypot(...center));
    const result = store.previewRing(options({ center }));
    assert.equal(result.objects.length, 12);
    for (const object of result.objects) {
      assert.ok(object.direction.every(Number.isFinite));
      assert.ok(Math.abs(dot(object.direction, unit) - Math.sqrt(3) / 2) < 1e-12);
    }
  }
});

test('ring identities reproduce by seed and configuration, previews are detached', () => {
  const store = storeFor();
  assert.deepEqual(store.previewRing(options()), storeFor().previewRing(options()));
  assert.notDeepEqual(store.previewRing(options()).objects, createStore(createProject(43)).previewRing(options()).objects);
  assert.notDeepEqual(store.previewRing(options()).objects, store.previewRing(options({ radius: 31 })).objects);
  assert.notDeepEqual(store.previewRing(options()).objects, store.previewRing(options({ center: [1, 0, 0] })).objects);
});

test('invalid or impossible ring settings fail atomically preserving redo and active edits', () => {
  const store = storeFor();
  store.commitLine({ type: 'tree', start: [0, 0, 1], end: [1, 0, 0], spacing: 30 }); store.undo();
  for (const bad of [null, {}, options({ type: 'mixed' }), options({ type: '__proto__' }), options({ radius: 4 }),
    options({ radius: 76 }), options({ radius: 20.5 }), options({ radius: '30' }), options({ spacing: 6 }),
    options({ spacing: 46 }), options({ spacing: 10.5 }), options({ spacing: NaN }),
    options({ center: [0, 0, 0] }), options({ center: [Infinity, 1, 0] }), options({ center: [0, 1] }),
    options({ radius: 5, spacing: 45 })]) {
    const before = structuredClone(store.project);
    for (const method of ['previewRing', 'commitRing']) assert.throws(() => store[method](bad), e => ['invalidRing', 'ringTooSparse'].includes(e.code));
    assert.deepEqual(store.project, before); assert.equal(store.canRedo, true); assert.equal(store.canUndo, false);
  }
  store.begin('tree', 0.3, 1); store.sample([0, 0, 1]);
  const drawing = structuredClone(store.project);
  for (const method of ['previewRing', 'commitRing']) assert.throws(() => store[method](options()), e => e.code === 'lineBusy');
  assert.deepEqual(store.project, drawing); assert.equal(store.active, true);
});

test('minimum and maximum valid ring radii produce closed finite candidates', () => {
  const store = storeFor();
  assert.equal(store.previewRing(options({ radius: 5, spacing: 7 })).requested, 4);
  assert.equal(store.previewRing(options({ radius: 75, spacing: 45 })).requested, 7);
});

test('ring commit is one exact undo step and revalidates locked and unlocked occupancy', () => {
  const doc = createProject(42);
  const first = storeFor().previewRing(options()).objects[0];
  doc.objects = [{ ...first, id: 'existing:locked', locked: true }];
  const store = createStore(doc), result = store.previewRing(options());
  assert.equal(result.blocked, 1);
  assert.equal(store.commitRing(options()), true);
  assert.deepEqual(store.project.objects, [...doc.objects, ...result.objects]);
  const placed = structuredClone(store.project.objects);
  assert.equal(store.commitRing(options()), false);
  store.project.name = 'Later'; store.project.settings.environment = 'desert';
  store.undo(); assert.deepEqual(store.project.objects, doc.objects); assert.equal(store.canUndo, false);
  assert.equal(store.project.name, 'Later'); assert.equal(store.project.settings.environment, 'desert');
  store.redo(); assert.deepEqual(store.project.objects, placed);
  // Revalidation must see an occupant introduced after a preview.
  const fresh = storeFor();
  fresh.previewRing(options());
  fresh.project.objects.push(first);
  assert.equal(fresh.previewRing(options()).blocked, 1);
  fresh.commitRing(options()); assert.equal(fresh.project.objects.length, 12);
});

test('full and occupied rings are no-ops that preserve redo and never exceed capacity', () => {
  const doc = createProject(42);
  doc.objects = Array.from({ length: MAX_OBJECTS - 1 }, (_, i) => ({ id: `old:${i}`, type: 'tree', direction: [0, -1, 0], scale: 1, heading: 0 }));
  const store = createStore(doc), preview = store.previewRing(options());
  assert.equal(preview.objects.length, 1); assert.equal(preview.limited, 11);
  store.commitRing(options()); assert.equal(store.project.objects.length, MAX_OBJECTS);
  assert.equal(store.commitRing(options()), false);
  store.undo(); assert.deepEqual(store.project.objects, doc.objects);
  const before = structuredClone(store.project);
  assert.equal(store.commitRing(options({ center: [0, -1, 0], radius: 5, spacing: 7 })), false);
  assert.deepEqual(store.project, before); assert.equal(store.canRedo, true);
  store.redo(); assert.equal(store.project.objects.length, MAX_OBJECTS);
});

test('ring history obeys the shared forty step bound without accumulating previews', () => {
  const store = storeFor();
  store.commitRing(options());
  const id = store.project.objects[0].id;
  for (let i = 0; i < 40; i++) store.setObjectLocked(id, i % 2 === 0);
  let count = 0;
  while (store.undo()) count++;
  assert.equal(count, 40);
  assert.equal(store.project.objects.length, 12);
});

test('confirmed rings survive legacy JSON migration, recovery and offline HTML without tool state', () => {
  for (const version of [1, 2]) {
    const doc = createProject(42); doc.version = version; delete doc.bookmarks; delete doc.view.zoom;
    const store = createStore(doc);
    store.previewRing(options()); assert.equal(store.project.objects.length, 0);
    store.commitRing(options({ type: 'house' }));
    const saved = parseProject(JSON.stringify(store.project));
    assert.deepEqual(createStore(saved).project, saved);
    const html = buildHTML(saved, '/* runtime */', 'en');
    const data = JSON.parse(html.match(/<script id="planet-data" type="application\/json">(.*?)<\/script>/s)[1]);
    assert.deepEqual(data, saved); assert.equal(Object.hasOwn(data, 'ring'), false);
  }
});
