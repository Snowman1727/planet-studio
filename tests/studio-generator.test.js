import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATOR_THEMES, generatePlanet } from '../prototype/studio/generator.js';
import { MAX_OBJECTS, createStore, parseProject } from '../prototype/studio/model.js';
import { BRUSHES } from '../prototype/studio/catalog.js';
import { buildHTML } from '../prototype/studio/export.js';

const distance = (a, b) => Math.acos(Math.max(-1, Math.min(1,
  a.direction.reduce((sum, value, index) => sum + value * b.direction[index], 0))));
const samples = Object.fromEntries(GENERATOR_THEMES.map((theme) => [theme, generatePlanet(theme, 42, 'en')]));

test('all three themes build complete editable layouts in their intended environments', () => {
  assert.deepEqual(GENERATOR_THEMES, ['forest', 'village', 'desert']);
  assert.equal(samples.forest.settings.environment, 'grass');
  assert.equal(samples.village.settings.environment, 'grass');
  assert.equal(samples.desert.settings.environment, 'desert');

  const requiredTypes = {
    forest: ['tree', 'broadleaf', 'flowers', 'rock', 'mushroom'],
    village: ['tree', 'house', 'broadleaf', 'flowers', 'rock'],
    desert: ['cactus', 'rock', 'house', 'broadleaf', 'flowers'],
  };
  for (const theme of GENERATOR_THEMES) {
    const project = samples[theme];
    assert.ok(project.objects.length >= 200, `${theme} should be a complete planet`);
    assert.ok(project.objects.length <= MAX_OBJECTS);
    assert.equal(new Set(project.objects.map((object) => object.id)).size, project.objects.length);
    assert.deepEqual(new Set(project.objects.map((object) => object.type)), new Set(requiredTypes[theme]));
    for (const object of project.objects) {
      assert.match(object.id, /^[\w:-]{1,64}$/);
      assert.ok(Object.hasOwn(BRUSHES, object.type));
      assert.ok(Math.abs(Math.hypot(...object.direction) - 1) < 1e-10);
    }
    assert.deepEqual(parseProject(JSON.stringify(project)), project);
  }
});

test('every generated object respects shared spherical footprints', () => {
  for (const theme of GENERATOR_THEMES) {
    const objects = samples[theme].objects;
    for (let i = 0; i < objects.length; i++) {
      for (let j = i + 1; j < objects.length; j++) {
        const a = objects[i];
        const b = objects[j];
        const minimum = BRUSHES[a.type].footprint * a.scale + BRUSHES[b.type].footprint * b.scale;
        assert.ok(distance(a, b) + 1e-8 >= minimum, `${theme}: ${a.id} overlaps ${b.id}`);
      }
    }
  }
});

test('theme and seed reproduce exactly while a different seed changes the layout', () => {
  const first = generatePlanet('forest', 42, 'en');
  const second = generatePlanet('forest', 42, 'en');
  const changed = generatePlanet('forest', 43, 'en');
  assert.deepEqual(first, second);
  assert.notEqual(first, second);
  assert.notDeepEqual(first.objects, changed.objects);
  assert.equal(generatePlanet('desert', 0, 'en').name, 'Dune Oasis Planet');
  assert.equal(generatePlanet('village', 4294967295, 'en').seed, 4294967295);
  const chinese = generatePlanet('forest', 42, 'zh-CN');
  assert.equal(chinese.name, '林海星球');
  assert.deepEqual(chinese.objects, first.objects);
});

test('invalid themes and seeds reject explicitly without producing a planet', () => {
  for (const theme of [undefined, null, '', 'grass', '__proto__', {}]) {
    assert.throws(() => generatePlanet(theme, 42, 'en'), (error) => error.code === 'invalidGeneratorTheme');
  }
  for (const seed of [undefined, null, '', '42', -1, 1.5, NaN, Infinity, 4294967296]) {
    assert.throws(() => generatePlanet('forest', seed, 'en'), (error) => error.code === 'invalidGeneratorSeed');
  }
});

test('generated planets remain normally editable and survive exact offline export', () => {
  for (const theme of GENERATOR_THEMES) {
    const project = structuredClone(samples[theme]);
    const target = project.objects[0];
    const store = createStore(project);
    assert.deepEqual(store.project, project);
    assert.equal(store.beginEdit(target.id), true);
    assert.equal(store.edit({ heading: Math.PI / 2 }), true);
    assert.equal(store.commit(), true);
    assert.equal(store.project.objects[0].heading, Math.PI / 2);
    assert.equal(store.undo(), true);
    assert.deepEqual(store.project, project);

    const html = buildHTML(project, '', 'en');
    const embedded = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(embedded, project);
  }
});
