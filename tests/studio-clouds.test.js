import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import * as cloudSettings from '../prototype/studio/clouds.js';
import { buildHTML } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

test('new and legacy projects receive enabled twelve-cloud defaults', () => {
  const project = createProject(42);
  assert.deepEqual(project.settings.clouds, { enabled: true, count: 12 });

  const legacy = {
    version: 1, generator: 1, name: '旧星球', seed: 42,
    settings: { snow: true, autoRotate: true },
    view: { x: 0, y: 0 },
    objects: [],
  };
  assert.deepEqual(parseProject(JSON.stringify(legacy)).settings.clouds, { enabled: true, count: 12 });
});

test('store cloud changes cancel drafts without clearing object redo', () => {
  const store = createStore(createProject(42));
  store.begin('tree', 0.28, 0.8);
  store.sample([0, 0, 1]);
  store.commit();
  store.undo();
  assert.equal(store.canRedo, true);

  store.begin('tree', 0.28, 0.8);
  store.sample([0.4, 0, 0.916515]);
  assert.equal(store.active, true);
  assert.equal(store.setClouds({ enabled: false, count: 8 }), true);
  assert.equal(store.active, false);
  assert.deepEqual(store.project.settings.clouds, { enabled: false, count: 8 });
  assert.equal(store.canRedo, true);
  assert.equal(store.setClouds({ enabled: false, count: 8 }), false);
  assert.throws(() => store.setClouds({ enabled: true, count: 3 }), { code: 'invalidProject' });
  assert.deepEqual(store.project.settings.clouds, { enabled: false, count: 8 });
});

test('cloud layout is deterministic, count-bound and keeps clusters around the sphere', () => {
  assert.equal(typeof cloudSettings.cloudAnchors, 'function');
  const anchors = cloudSettings.cloudAnchors(42, 12);
  assert.equal(anchors.length, 12);
  assert.deepEqual(cloudSettings.cloudAnchors(42, 12), anchors);
  assert.notDeepEqual(cloudSettings.cloudAnchors(43, 12), anchors);
  for (const anchor of anchors) {
    assert.ok(Math.abs(Math.hypot(...anchor.direction) - 1) < 1e-10);
    assert.ok(Math.abs(anchor.direction[1]) <= 0.62);
    assert.ok(anchor.scale >= 0.7 && anchor.scale <= 1.25);
  }
});

test('cloud settings accept only integer counts from four through twenty-four', () => {
  for (const count of [4, 12, 24]) {
    assert.deepEqual(cloudSettings.parseClouds({ enabled: true, count }), { enabled: true, count });
  }
  for (const count of [3, 25, 4.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => cloudSettings.parseClouds({ enabled: true, count }), TypeError);
  }
});

test('cloud settings round-trip in projects and standalone HTML', () => {
  const project = createProject(9);
  project.settings.clouds = { enabled: false, count: 24 };
  assert.deepEqual(parseProject(JSON.stringify(project)), project);

  const html = buildHTML(project, '', 'en');
  const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(saved, project);
  assert.deepEqual(saved.settings.clouds, { enabled: false, count: 24 });
});

test('cloud controls and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'clouds'), '环绕云层');
  assert.equal(t('en', 'clouds'), 'Orbiting clouds');
  assert.equal(t('zh-CN', 'cloudCount'), '云团数量');
  assert.equal(t('en', 'cloudCount'), 'Cloud clusters');
  assert.equal(t('zh-CN', 'cloudsChanged'), '环绕云层已更新。');
  assert.equal(t('en', 'cloudsChanged'), 'Orbiting clouds updated.');
});

test('cloud panel exposes enabled and bounded count controls', () => {
  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  assert.match(html, /<fieldset class="cloud-options">/);
  assert.match(html, /id="clouds-enabled"[^>]*type="checkbox"/);
  assert.match(html, /id="cloud-count"[^>]*min="4"[^>]*max="24"[^>]*step="1"/);
  assert.match(html, /id="cloud-count-value"/);
});
