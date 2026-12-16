import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import {
  smokeActive,
  smokeDefaults,
  smokePuff,
  smokeSources,
  parseSmoke,
} from '../prototype/studio/smoke.js';
import { buildHTML } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

const house = (id, variant, direction = [0, 0, 1], heading = 0) => ({
  id,
  type: 'house',
  direction,
  scale: 1,
  heading,
  ...(variant === 0 ? {} : { variant }),
});

test('new and legacy projects receive enabled chimney smoke defaults', () => {
  const project = createProject(42);
  assert.deepEqual(project.settings.smoke, { enabled: true });
  assert.deepEqual(smokeDefaults(), { enabled: true });

  const current = structuredClone(project);
  delete current.settings.smoke;
  assert.deepEqual(parseProject(JSON.stringify(current)).settings.smoke, { enabled: true });

  const legacy = {
    version: 1,
    generator: 1,
    name: '旧星球',
    seed: 42,
    settings: { snow: true, autoRotate: true },
    view: { x: 0, y: 0 },
    objects: [],
  };
  assert.deepEqual(parseProject(JSON.stringify(legacy)).settings.smoke, { enabled: true });
});

test('smoke settings reject missing, unknown and non-boolean values', () => {
  assert.deepEqual(parseSmoke({ enabled: false }), { enabled: false });
  for (const value of [null, [], {}, { enabled: 'yes' }, { enabled: true, density: 2 }]) {
    assert.throws(() => parseSmoke(value), TypeError);
  }

  const project = createProject(42);
  project.settings.smoke = { enabled: 1 };
  assert.throws(() => parseProject(JSON.stringify(project)), { code: 'invalidProject' });
});

test('store smoke changes cancel drafts without clearing object redo', () => {
  const store = createStore(createProject(42));
  store.begin('tree', 0.28, 0.8);
  store.sample([0, 0, 1]);
  store.commit();
  store.undo();
  assert.equal(store.canRedo, true);

  store.begin('tree', 0.28, 0.8);
  store.sample([0.4, 0, 0.916515139]);
  assert.equal(store.active, true);
  assert.equal(store.setSmoke({ enabled: false }), true);
  assert.equal(store.active, false);
  assert.deepEqual(store.project.settings.smoke, { enabled: false });
  assert.equal(store.canRedo, true);
  assert.equal(store.setSmoke({ enabled: false }), false);
  assert.throws(() => store.setSmoke({ enabled: 'yes' }), { code: 'invalidProject' });
  assert.deepEqual(store.project.settings.smoke, { enabled: false });
});

test('only cabins become smoke sources and all three variants have chimney anchors', () => {
  const objects = [
    house('classic', 0, [0, 0, 1], 0.2),
    house('round', 1, [1, 0, 0], 1.1),
    house('long', 2, [0, 1, 0], 2.3),
    { id: 'tree', type: 'tree', direction: [0, -1, 0], scale: 1, heading: 0 },
  ];
  const before = structuredClone(objects);
  const sources = smokeSources(objects);
  assert.equal(sources.length, 3);
  assert.deepEqual(sources.map((source) => source.id), ['classic', 'round', 'long']);
  assert.deepEqual(objects, before);
  const anchors = Object.fromEntries(sources.map((source) => [source.variant, source.anchor]));
  assert.deepEqual(Object.keys(anchors).sort(), ['0', '1', '2']);
  assert.ok(anchors[0][1] > 0.41);
  assert.ok(anchors[1][1] > 0.3);
  assert.ok(anchors[2][1] > 0.25);
  assert.deepEqual(smokeSources([objects[3]]), []);
  assert.deepEqual(smokeSources([]), []);
});

test('smoke puffs rise in deterministic local coordinates and follow source heading', () => {
  const [source] = smokeSources([house('cabin', 0, [0, 0, 1], 1.4)]);
  const first = smokePuff(source, 2, 0.8);
  assert.deepEqual(smokePuff(source, 2, 0.8), first);
  assert.ok(first.position[1] >= source.anchor[1] + 0.04);
  assert.ok(first.position[1] <= source.anchor[1] + 0.4);
  assert.ok(first.scale > 0 && first.scale < 0.09);
  assert.notDeepEqual(smokePuff(source, 3, 0.8).position, first.position);

  const rotated = smokeSources([house('cabin', 0, [0, 1, 0], 2.2)])[0];
  assert.deepEqual(rotated.direction, [0, 1, 0]);
  assert.equal(rotated.heading, 2.2);
  assert.deepEqual(smokePuff(rotated, 2, 0.8).position, first.position);
});

test('smoke animates only when enabled, presenting and motion is allowed', () => {
  const base = { enabled: true, sourceCount: 2, presenting: true, paused: false, reducedMotion: false };
  assert.equal(smokeActive(base), true);
  assert.equal(smokeActive({ ...base, enabled: false }), false);
  assert.equal(smokeActive({ ...base, sourceCount: 0 }), false);
  assert.equal(smokeActive({ ...base, presenting: false }), false);
  assert.equal(smokeActive({ ...base, paused: true }), false);
  assert.equal(smokeActive({ ...base, reducedMotion: true }), false);
});

test('smoke settings round-trip in projects and standalone HTML', () => {
  const project = createProject(9);
  project.settings.smoke = { enabled: false };
  assert.deepEqual(parseProject(JSON.stringify(project)), project);

  const html = buildHTML(project, '', 'en');
  const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(saved, project);
  assert.deepEqual(saved.settings.smoke, { enabled: false });
});

test('smoke controls and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'smoke'), '炊烟');
  assert.equal(t('en', 'smoke'), 'Chimney smoke');
  assert.equal(t('zh-CN', 'smokeToggle'), '显示炊烟');
  assert.equal(t('en', 'smokeToggle'), 'Show chimney smoke');
  assert.equal(t('zh-CN', 'smokeChanged'), '炊烟已更新。');
  assert.equal(t('en', 'smokeChanged'), 'Chimney smoke updated.');
});

test('smoke panel exposes a disabled-capable project checkbox', () => {
  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  assert.match(html, /<fieldset class="smoke-options">/);
  assert.match(html, /id="smoke-enabled"[^>]*type="checkbox"/);
});
