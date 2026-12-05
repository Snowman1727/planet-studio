import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import { ENVIRONMENTS } from '../prototype/studio/catalog.js';
import { buildHTML } from '../prototype/studio/export.js';
import { createLibrary } from '../prototype/studio/library.js';

const read = doc => parseProject(JSON.stringify(doc));
const object = { id: 'pine-1', type: 'tree', direction: [0, 0, 1], scale: 1.2, heading: 0.4, locked: true };

test('autumn is a complete distinct environment and preserves layout across all themes', async () => {
  const { resolvePalette } = await import('../prototype/studio/colors.js');
  assert.deepEqual(Object.keys(ENVIRONMENTS), ['snow', 'grass', 'desert', 'autumn']);
  const autumn = resolvePalette({ environment: 'autumn' });
  assert.equal(autumn.land, 0xb56a42);
  assert.equal(autumn.pine, 0x8a5a32);
  assert.equal(autumn.sunlight, 0xffd3a0);
  for (const environment of ['snow', 'grass', 'desert']) {
    assert.notEqual(autumn.land, ENVIRONMENTS[environment].land);
    assert.notEqual(autumn.pine, ENVIRONMENTS[environment].pine);
    assert.notEqual(autumn.sunlight, ENVIRONMENTS[environment].sunlight);
  }
  const store = createStore(createProject(42));
  store.begin('tree', 0.2, 1); store.sample([0, 0, 1]); store.commit();
  store.project.objects[0].locked = true;
  const before = structuredClone({ objects: store.project.objects, view: store.project.view });
  for (const environment of ['grass', 'desert', 'autumn', 'snow']) store.project.settings.environment = environment;
  assert.deepEqual({ objects: store.project.objects, view: store.project.view }, before);
  assert.equal(store.project.objects[0].locked, true);
});

test('autumn accepts custom colors and reset returns its exact defaults', async () => {
  const { resolvePalette } = await import('../prototype/studio/colors.js');
  const themed = resolvePalette({ environment: 'autumn', colors: { land: '#112233', vegetation: '#445566' } });
  assert.equal(themed.land, 0x112233);
  assert.equal(themed.pine, 0x445566);
  assert.equal(themed.sunlight, ENVIRONMENTS.autumn.sunlight);
  const doc = createProject(7);
  doc.settings.environment = 'autumn';
  doc.settings.colors = { land: '#112233' };
  assert.equal(read(doc).settings.environment, 'autumn');
  delete doc.settings.colors;
  assert.deepEqual(resolvePalette(read(doc).settings), ENVIRONMENTS.autumn);
});

test('legacy projects migrate while schema2 autumn round-trips and unknown names reject', () => {
  const legacy = { version: 1, generator: 1, name: 'Old', seed: 3, settings: { snow: true, autoRotate: false }, view: { x: 0, y: 0 }, objects: [object] };
  const migrated = read(legacy);
  assert.equal(migrated.settings.environment, 'snow');
  assert.deepEqual(migrated.objects, [object]);
  const autumn = createProject(9);
  autumn.settings.environment = 'autumn';
  autumn.objects = [object];
  assert.deepEqual(read(autumn), autumn);
  autumn.settings.environment = 'fall';
  assert.throws(() => read(autumn));
});

test('recovery library and offline HTML preserve autumn without changing objects', async () => {
  const doc = createProject(11);
  doc.settings.environment = 'autumn';
  doc.objects = [object];
  const values = new Map();
  const library = createLibrary({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) });
  const saved = await library.save(doc);
  assert.equal(library.open(saved.id).settings.environment, 'autumn');
  assert.deepEqual(library.open(saved.id).objects, [object]);
  const html = buildHTML(doc, '', 'en');
  assert.match(html, /"environment":"autumn"/);
  assert.match(html, new RegExp(object.id));
});
