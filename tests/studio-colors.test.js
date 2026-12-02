import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import { ENVIRONMENTS } from '../prototype/studio/catalog.js';
import { buildHTML } from '../prototype/studio/export.js';
import { createLibrary } from '../prototype/studio/library.js';

const colors = { land: '#e85483', vegetation: '#35b8c9' };
const stringify = JSON.stringify;
const read = doc => parseProject(stringify(doc));
const paint = store => {
  store.begin('tree', 0.3, 0.8);
  store.sample([0, 0, 1]);
  store.commit();
};

test('partial custom colors survive import normalized without aliasing caller data', () => {
  const doc = createProject(42);
  doc.settings.colors = { land: '#E85483' };
  const parsed = read(doc);
  assert.deepEqual(parsed.settings.colors, { land: '#e85483' });
  doc.settings.colors.land = '#000000';
  assert.equal(parsed.settings.colors.land, '#e85483');
  assert.deepEqual(read(parsed), parsed);
});

test('explicit invalid color settings reject instead of silently losing appearance', () => {
  for (const invalid of [null, [], '', 42, true, { land: '#fff' }, { land: 'red' },
    { land: '#gg1122' }, { vegetation: 0xff0000 }, { land: '#12345678' },
    { land: '#123456\n' }, { vegetation: null }, { roof: '#112233' },
    JSON.parse('{"__proto__":"#112233"}'), { constructor: '#112233' }]) {
    const doc = createProject();
    doc.settings.colors = invalid;
    assert.throws(() => read(doc), error => error.code === 'invalidProject', stringify(invalid));
  }
});

test('legacy documents retain exact defaults while an empty color map canonicalizes away', async () => {
  const { resolvePalette } = await import('../prototype/studio/colors.js');
  for (const version of [1, 2]) {
    const doc = createProject(42);
    doc.version = version;
    const parsed = read(doc);
    assert.equal(Object.hasOwn(parsed.settings, 'colors'), false);
    assert.deepEqual(resolvePalette(parsed.settings), ENVIRONMENTS.snow);
  }
  const doc = createProject();
  doc.settings.colors = {};
  assert.equal(Object.hasOwn(read(doc).settings, 'colors'), false);
});

test('palette overrides recolor land and foliage without altering light or other material roles', async () => {
  const { resolvePalette } = await import('../prototype/studio/colors.js');
  const before = structuredClone(ENVIRONMENTS);
  for (const environment of ['snow', 'grass', 'desert']) {
    const theme = resolvePalette({ environment, colors });
    assert.equal(theme.land, 0xe85483);
    assert.equal(theme.pine, 0x35b8c9);
    assert.equal(theme.leaf, 0x35b8c9);
    assert.notEqual(theme.shade, theme.land);
    assert.notEqual(theme.tip, theme.pine);
    assert.equal(theme.leafTip, theme.tip);
    for (const key of ['ambient', 'groundLight', 'sunlight', 'rim', 'rock', 'petals', 'petalsAlt', 'mushroom']) {
      assert.equal(theme[key], ENVIRONMENTS[environment][key], key);
    }
    theme.pine = 0;
  }
  assert.deepEqual(ENVIRONMENTS, before);
});

test('partial overrides and black or white remain valid finite shading colors', async () => {
  const { resolvePalette } = await import('../prototype/studio/colors.js');
  const landOnly = resolvePalette({ environment: 'grass', colors: { land: '#000000' } });
  assert.equal(landOnly.land, 0);
  assert.equal(landOnly.pine, ENVIRONMENTS.grass.pine);
  const vegetationOnly = resolvePalette({ environment: 'desert', colors: { vegetation: '#ffffff' } });
  assert.equal(vegetationOnly.land, ENVIRONMENTS.desert.land);
  assert.equal(vegetationOnly.leaf, 0xffffff);
  for (const color of ['#000000', '#ffffff']) {
    const theme = resolvePalette({ environment: 'snow', colors: { land: color, vegetation: color } });
    for (const key of ['land', 'shade', 'pine', 'tip', 'leaf', 'leafTip']) {
      assert.ok(Number.isInteger(theme[key]) && theme[key] >= 0 && theme[key] <= 0xffffff);
    }
  }
});

test('color changes preserve exact objects locks views and brush redo', () => {
  const store = createStore(createProject(42));
  paint(store);
  const poses = structuredClone(store.project.objects);
  const view = structuredClone(store.project.view);
  store.undo();
  assert.equal(store.canRedo, true);
  assert.equal(store.setColor('land', '#E85483'), true);
  assert.equal(store.setColor('vegetation', '#35b8c9'), true);
  assert.equal(store.canUndo, false);
  assert.equal(store.canRedo, true);
  store.redo();
  assert.deepEqual(store.project.objects, poses);
  assert.deepEqual(store.project.view, view);
  assert.deepEqual(store.project.settings.colors, colors);
  store.setObjectLocked(poses[0].id, true);
  const locked = structuredClone(store.project.objects);
  store.setColor('land', '#000000');
  assert.deepEqual(store.project.objects, locked);
  store.undo();
  assert.equal(store.project.settings.colors.land, '#000000');
});

test('setting or resetting colors cancels transient painting without saving its objects', () => {
  const store = createStore(createProject(42));
  store.begin('tree', 0.4, 1);
  store.sample([0, 0, 1]);
  assert.ok(store.project.objects.length > 0);
  store.setColor('land', '#e85483');
  assert.equal(store.active, false);
  assert.deepEqual(store.project.objects, []);
  store.begin('tree', 0.4, 1);
  store.sample([0, 0, 1]);
  assert.equal(store.resetColors(), true);
  assert.deepEqual(store.project.objects, []);
  assert.equal(store.canUndo, false);
});

test('reset restores current environment defaults and no-op updates preserve redo', async () => {
  const { resolvePalette } = await import('../prototype/studio/colors.js');
  const store = createStore(createProject(42));
  paint(store);
  store.undo();
  store.setColor('land', '#e85483');
  assert.equal(store.setColor('land', '#E85483'), false);
  store.project.settings.environment = 'desert';
  assert.equal(resolvePalette(store.project.settings).land, 0xe85483);
  assert.equal(store.resetColors(), true);
  assert.equal(store.resetColors(), false);
  assert.deepEqual(resolvePalette(store.project.settings), ENVIRONMENTS.desert);
  assert.equal(Object.hasOwn(store.project.settings, 'colors'), false);
  assert.equal(store.canRedo, true);
});

test('invalid programmatic color updates do not mutate the project or cancel its gesture', () => {
  const store = createStore(createProject(42));
  store.begin('tree', 0.3, 1);
  const before = stringify(store.project);
  for (const [role, color] of [['roof', '#123456'], ['land', '#fff'], ['vegetation', null], ['__proto__', '#112233']]) {
    assert.throws(() => store.setColor(role, color), error => error.code === 'invalidColors');
    assert.equal(stringify(store.project), before);
    assert.equal(store.active, true);
  }
});

test('actual HTML data and local library preserve custom palette and exact confirmed objects', async () => {
  const store = createStore(createProject(42));
  paint(store);
  store.setColor('land', '#e85483');
  store.setColor('vegetation', '#35b8c9');
  const html = buildHTML(store.project, '', 'en');
  const embedded = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([^]*?)<\/script>/)[1]);
  assert.deepEqual(embedded, store.project);
  assert.deepEqual(embedded.settings.colors, colors);
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const library = createLibrary(storage, { request: async (_key, _options, callback) => callback() });
  const entry = await library.save(store.project);
  assert.deepEqual(library.open(entry.id), store.project);
  const replacement = createStore(createProject());
  replacement.replace(library.open(entry.id));
  assert.deepEqual(replacement.project, store.project);
});
