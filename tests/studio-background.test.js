import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  BACKGROUND_IDS,
  STARRY_SKY,
  applyBackground,
  isBackground,
  parseBackground,
  starsVisible,
} from '../prototype/studio/background.js';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import { buildHTML, imageOptions } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

const front = [0, 0, 1];

function paint(store) {
  store.begin('tree', 0.3, 1);
  store.sample(front);
  store.commit();
}

function sceneParts() {
  return {
    scene: new THREE.Scene(),
    stars: new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({ color: 0xabcbbf, transparent: true, opacity: 0.02, size: 0.01 }),
    ),
  };
}

test('new and older projects safely default to a solid background', () => {
  const project = createProject(42);
  assert.equal(project.settings.background, 'solid');

  const schemaOne = {
    version: 1, generator: 1, name: 'Old planet', seed: 42,
    settings: { snow: false, autoRotate: true },
    view: { x: 0.12, y: -0.2 }, objects: [],
  };
  assert.equal(parseProject(JSON.stringify(schemaOne)).settings.background, 'solid');

  const oldSchemaTwo = createProject(42);
  delete oldSchemaTwo.settings.background;
  assert.equal(parseProject(JSON.stringify(oldSchemaTwo)).settings.background, 'solid');
});

test('solid, starry and transparent backgrounds round-trip while invalid values fail', () => {
  assert.deepEqual(BACKGROUND_IDS, ['solid', 'stars', 'transparent']);
  for (const background of BACKGROUND_IDS) {
    const project = createProject(42);
    project.settings.background = background;
    assert.equal(isBackground(background), true);
    assert.equal(parseBackground(background), background);
    assert.deepEqual(parseProject(JSON.stringify(project)), project);
  }
  for (const value of [null, '', 'space', '__proto__', {}, [], true, 0]) {
    const project = createProject(42);
    project.settings.background = value;
    assert.equal(isBackground(value), false);
    assert.throws(() => parseBackground(value), TypeError);
    assert.throws(() => parseProject(JSON.stringify(project)), { code: 'invalidProject' });
  }
});

test('each background applies distinct scene and star appearance', () => {
  const solid = sceneParts();
  applyBackground('solid', { ...solid, solidSky: 0xa9e6f3 });
  assert.equal(solid.scene.background.getHex(), 0xa9e6f3);

  const starry = sceneParts();
  applyBackground('stars', { ...starry, solidSky: 0xa9e6f3 });
  assert.equal(starry.scene.background.getHex(), STARRY_SKY);
  assert.ok(starry.stars.material.opacity >= 0.8);
  assert.ok(starry.stars.material.size >= 0.03);

  const transparent = sceneParts();
  applyBackground('transparent', { ...transparent, solidSky: 0xa9e6f3 });
  assert.equal(transparent.scene.background, null);

  assert.equal(starsVisible('solid', 'night', false), false);
  assert.equal(starsVisible('stars', 'day', false), true);
  assert.equal(starsVisible('transparent', 'night', true), false);
});

test('background setter rejects invalid values, ignores duplicates and preserves project state', () => {
  const store = createStore(createProject(42));
  paint(store);
  store.project.view = { x: 0.4, y: 1.2, zoom: 1.35 };
  store.addBookmark('Kept view', store.project.view);
  store.undo();
  assert.equal(store.canRedo, true);
  const kept = structuredClone({
    objects: store.project.objects,
    view: store.project.view,
    bookmarks: store.project.bookmarks,
    redo: store.canRedo,
  });

  assert.equal(store.setBackground('solid'), false);
  assert.equal(store.setBackground('stars'), true);
  assert.equal(store.project.settings.background, 'stars');
  assert.equal(store.setBackground('stars'), false);
  for (const value of [null, '', 'space', {}, true]) {
    assert.throws(() => store.setBackground(value), { code: 'invalidProject' });
  }
  assert.deepEqual({
    objects: store.project.objects,
    view: store.project.view,
    bookmarks: store.project.bookmarks,
    redo: store.canRedo,
  }, kept);
});

test('standalone HTML and PNG options retain the saved background', () => {
  for (const background of BACKGROUND_IDS) {
    const project = createProject(9);
    project.settings.background = background;
    const html = buildHTML(project, '', 'en');
    const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(saved, project);
    assert.deepEqual(imageOptions({ size: 1024, background }), { size: 1024, background });
  }
  for (const background of [null, '', 'space', {}, true]) {
    assert.throws(() => imageOptions({ size: 1024, background }));
  }
});

test('background controls and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'background'), '背景');
  assert.equal(t('en', 'background'), 'Background');
  assert.equal(t('zh-CN', 'backgroundSolid'), '纯色');
  assert.equal(t('en', 'backgroundSolid'), 'Solid');
  assert.equal(t('zh-CN', 'backgroundStars'), '星空');
  assert.equal(t('en', 'backgroundStars'), 'Starry');
  assert.equal(t('zh-CN', 'backgroundTransparent'), '透明');
  assert.equal(t('en', 'backgroundTransparent'), 'Transparent');
  assert.equal(t('zh-CN', 'backgroundChanged', { background: '星空' }), '已切换为星空背景。');
  assert.equal(t('en', 'backgroundChanged', { background: 'Starry' }), 'Background set to Starry.');

  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  for (const background of BACKGROUND_IDS) {
    assert.match(html, new RegExp(`name="background" value="${background}"`));
  }
  assert.match(html, /id="png-background"/);
});
