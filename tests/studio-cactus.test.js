import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import * as assets from '../prototype/studio/assets.js';
import { BRUSHES } from '../prototype/studio/catalog.js';
import { createProject, createStore, parseProject, MAX_OBJECTS } from '../prototype/studio/model.js';
import { buildHTML } from '../prototype/studio/export.js';
import { createLibrary } from '../prototype/studio/library.js';
import { validateBrushSettings } from '../prototype/studio/brush-presets.js';

const front = [0, 0, 1];
const paint = (store, type = 'cactus', direction = front) => {
  store.begin(type, 0.55, 1); store.sample(direction); store.commit();
};
const read = doc => parseProject(JSON.stringify(doc));
const key = object => {
  assert.equal(typeof assets.assetKey, 'function', 'stable asset partition API missing');
  return assets.assetKey(object);
};

test('cactus region paints a reproducible population of all three stable silhouettes', () => {
  const a = createStore(createProject(42)), b = createStore(createProject(42));
  paint(a); paint(b);
  assert.ok(a.project.objects.length >= 10);
  assert.deepEqual(a.project.objects, b.project.objects);
  assert.ok(a.project.objects.every(o => o.type === 'cactus'));
  assert.deepEqual(new Set(a.project.objects.map(key)), new Set(['cactus:0', 'cactus:1', 'cactus:2']));
  assert.ok(a.project.objects.every(o => Math.acos(o.direction[2]) + 0.085 * o.scale <= 0.55 + 1e-8));
});

test('three cactus recipes are visibly distinct and every transformed vertex fits safe bounds', () => {
  const { parts, materials } = assets.createAssets();
  try {
    const signatures = [];
    for (const variant of [0, 1, 2]) {
      const recipe = parts.filter(p => p.key === `cactus:${variant}`);
      assert.ok(recipe.length >= 3, `missing visible cactus recipe${variant}`);
      assert.ok(recipe.every(p => p.type === 'cactus' && !p.snow));
      let minY = Infinity, maxY = -Infinity;
      const signature = [];
      for (const part of recipe) {
        const positions = part.geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const p = new Vector3().fromBufferAttribute(positions, i).applyMatrix4(part.local);
          assert.ok(p.toArray().every(Number.isFinite));
          assert.ok(Math.hypot(p.x, p.z) <= 0.17, `${variant} outside conservative footprint`);
          assert.ok(p.y >= -0.025 && p.y <= 0.7, `${variant} floats or clips camera`);
          minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
          signature.push(...p.toArray());
        }
      }
      assert.ok(minY < 0.025 && maxY > 0.18);
      assert.ok(recipe.some(p => p.mat === materials.leaf));
      signatures.push(JSON.stringify(signature));
    }
    assert.equal(new Set(signatures).size, 3, 'silhouettes must not be copies');
    for (const part of parts.filter(p => !['cactus', 'house'].includes(p.type))) assert.equal(part.key, part.type);
    for (const part of parts.filter(p => p.type === 'house')) assert.ok(['house', 'house:1', 'house:2'].includes(part.key));
  } finally {
    new Set(parts.map(p => p.geometry)).forEach(g => g.dispose());
    Object.values(materials).forEach(m => m.dispose());
  }
});

test('asset identity survives rotation scaling reordering and deletion without changing legacy keys', () => {
  const a = { id: 'cactus:0', type: 'cactus', scale: 1, heading: 0 };
  const b = { id: 'cactus:1', type: 'cactus', scale: 1, heading: 0 };
  const original = key(a);
  assert.notEqual(key(a), key(b));
  assert.equal(key({ ...a, scale: 1.2, heading: 5, direction: [1, 0, 0] }), original);
  assert.equal([b, a].map(key)[1], original);
  for (const type of ['tree', 'house', 'broadleaf', 'flowers', 'rock', 'mushroom']) assert.equal(key({ id: a.id, type }), type);
});

test('cactus respects cross-type footprints and never moves a locked neighbor', () => {
  const doc = createProject(42);
  doc.objects = [{ id: 'protected', type: 'house', direction: front, scale: 1.2, heading: 0, locked: true }];
  const store = createStore(doc);
  paint(store); paint(store, 'tree');
  assert.deepEqual(store.project.objects[0], doc.objects[0]);
  for (const [i, a] of store.project.objects.entries()) {
    for (const b of store.project.objects.slice(i + 1)) {
      const dot = a.direction.reduce((sum, n, j) => sum + n * b.direction[j], 0);
      assert.ok(Math.acos(Math.min(1, dot)) + 1e-9 >= BRUSHES[a.type].footprint * a.scale + BRUSHES[b.type].footprint * b.scale);
    }
  }
});

test('cactus supports selective erase edit lock cancel and exact whole-stroke undo redo', () => {
  const store = createStore(createProject(42));
  paint(store);
  const saved = structuredClone(store.project.objects);
  const selected = saved[0];
  assert.equal(store.setObjectLocked(selected.id, true), true);
  const locked = structuredClone(store.project.objects[0]);
  store.begin('erase', 0.7, 1, 'cactus'); store.sample(front); store.commit();
  assert.deepEqual(store.project.objects, [locked]);
  store.undo(); assert.equal(store.project.objects.length, saved.length);
  store.undo(); assert.deepEqual(store.project.objects, saved);
  store.undo(); assert.deepEqual(store.project.objects, []);
  store.redo(); assert.deepEqual(store.project.objects, saved);
  const originalKey = key(selected);
  assert.equal(store.beginEdit(selected.id), true);
  assert.equal(store.edit({ scale: 0.75, heading: 4 }), true);
  store.commit();
  assert.equal(key(store.project.objects[0]), originalKey);
  store.undo(); assert.deepEqual(store.project.objects, saved);
  store.begin('cactus', 0.55, 1); store.sample([0, 0, -1]); store.cancel();
  assert.deepEqual(store.project.objects, saved);
});

test('old schema1 and schema2 poses remain exact while cactus is accepted only by schema2', () => {
  const doc = createProject(42);
  doc.objects = [{ id: 'old', type: 'tree', direction: front, scale: 1, heading: 0 }];
  for (const version of [1, 2]) {
    assert.deepEqual(read({ ...doc, version }).objects, doc.objects);
  }
  doc.objects[0].type = 'cactus';
  assert.deepEqual(read(doc).objects, doc.objects);
  assert.throws(() => read({ ...doc, version: 1 }), e => e.code === 'invalidProject');
  doc.objects[0].type = 'cactus:3';
  assert.throws(() => read(doc), e => e.code === 'invalidProject');
});

test('cactus data and silhouette identities survive recovery library JSON and inert standalone HTML', async () => {
  const store = createStore(createProject(42));
  paint(store); store.setObjectLocked(store.project.objects[0].id, true);
  store.project.settings.environment = 'desert'; store.setColor('vegetation', '#35b8c9');
  const expected = structuredClone(store.project);
  assert.deepEqual(createStore(read(expected)).project, expected);
  const html = buildHTML(expected, '', 'en');
  const data = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([^]*?)<\/script>/)[1]);
  assert.deepEqual(data, expected);
  assert.deepEqual(data.objects.map(key), expected.objects.map(key));
  const values = new Map(), storage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
  const library = createLibrary(storage, { request: async (_k, _o, cb) => cb() });
  const entry = await library.save(expected);
  assert.deepEqual(library.open(entry.id), expected);
});

test('cactus brush presets and both arrangement tools preserve the new type and capacity limit', () => {
  assert.equal(validateBrushSettings({ mode: 'cactus', radius: 20, density: 80, mix: { tree: 60, flowers: 30, rock: 10 } }).mode, 'cactus');
  const store = createStore(createProject(42));
  assert.equal(store.commitLine({ type: 'cactus', start: front, end: [1, 0, 0], spacing: 18 }), true);
  assert.equal(store.commitRing({ type: 'cactus', center: [0, 1, 0], radius: 30, spacing: 18 }), true);
  assert.ok(store.project.objects.every(o => o.type === 'cactus'));
  assert.ok(new Set(store.project.objects.map(key)).size === 3);
  const full = createProject(42);
  full.objects = Array.from({ length: MAX_OBJECTS }, (_, i) => ({ id: `old:${i}`, type: 'tree', direction: [0, 0, -1], scale: 1, heading: 0 }));
  const limited = createStore(full);
  paint(limited);
  assert.equal(limited.project.objects.length, MAX_OBJECTS);
  assert.equal(limited.canUndo, false);
});
