import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  TIME_OF_DAY_IDS,
  applyTimeOfDay,
  isTimeOfDay,
} from '../prototype/studio/time-of-day.js';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import { buildHTML } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

const front = [0, 0, 1];

function paint(store) {
  store.begin('tree', 0.3, 1);
  store.sample(front);
  store.commit();
}

function lightingSnapshot(mode) {
  const ambient = new THREE.HemisphereLight(0xd6fff2, 0x223342, 1);
  const light = new THREE.DirectionalLight(0xf3f8ff, 1);
  const rim = new THREE.DirectionalLight(0x93efd6, 1);
  const stars = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({ color: 0xabcbbf, transparent: true, opacity: 0 }),
  );
  const scene = new THREE.Scene();
  const renderer = { toneMappingExposure: 1 };
  const windowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  applyTimeOfDay(mode, { renderer, scene, ambient, light, rim, stars, windowMaterial });
  return {
    sky: scene.background.getHex(),
    exposure: renderer.toneMappingExposure,
    ambientIntensity: ambient.intensity,
    ambientColor: ambient.color.getHex(),
    sunlightIntensity: light.intensity,
    sunlightColor: light.color.getHex(),
    rimIntensity: rim.intensity,
    starOpacity: stars.material.opacity,
    starSize: stars.material.size,
    windowColor: windowMaterial.color.getHex(),
  };
}

test('new and legacy projects safely default to daytime', () => {
  const project = createProject(42);
  assert.equal(project.settings.timeOfDay, 'day');

  const schemaOne = {
    version: 1, generator: 1, name: 'Old planet', seed: 42,
    settings: { snow: false, autoRotate: true },
    view: { x: 0.12, y: -0.2 }, objects: [],
  };
  assert.equal(parseProject(JSON.stringify(schemaOne)).settings.timeOfDay, 'day');

  const oldSchemaTwo = createProject(42);
  delete oldSchemaTwo.settings.timeOfDay;
  assert.equal(parseProject(JSON.stringify(oldSchemaTwo)).settings.timeOfDay, 'day');
});

test('day, dusk and night round-trip exactly while explicit invalid values are rejected', () => {
  assert.deepEqual(TIME_OF_DAY_IDS, ['day', 'dusk', 'night']);
  for (const mode of TIME_OF_DAY_IDS) {
    const project = createProject(42);
    project.settings.timeOfDay = mode;
    assert.equal(isTimeOfDay(mode), true);
    assert.deepEqual(parseProject(JSON.stringify(project)), project);
  }
  for (const value of [null, '', 'noon', '__proto__', {}, [], true, 0]) {
    const project = createProject(42);
    project.settings.timeOfDay = value;
    assert.equal(isTimeOfDay(value), false);
    assert.throws(() => parseProject(JSON.stringify(project)), { code: 'invalidProject' });
  }
});

test('the three scenes coordinate distinct lighting, stars and cabin windows', () => {
  const day = lightingSnapshot('day');
  const dusk = lightingSnapshot('dusk');
  const night = lightingSnapshot('night');
  assert.equal(new Set([day.sky, dusk.sky, night.sky]).size, 3);
  assert.equal(new Set([day.ambientColor, dusk.ambientColor, night.ambientColor]).size, 3);
  assert.equal(new Set([day.sunlightColor, dusk.sunlightColor, night.sunlightColor]).size, 3);
  assert.ok(day.exposure > night.exposure);
  assert.ok(day.sunlightIntensity > night.sunlightIntensity);
  assert.ok(day.starOpacity < dusk.starOpacity && dusk.starOpacity < night.starOpacity);
  assert.ok(day.starSize < dusk.starSize && dusk.starSize < night.starSize);
  assert.equal(new Set([day.windowColor, dusk.windowColor, night.windowColor]).size, 3);
  const warmth = hex => (hex >> 16 & 0xff) / Math.max(1, hex & 0xff);
  assert.ok(warmth(day.windowColor) < warmth(dusk.windowColor));
  assert.ok(warmth(dusk.windowColor) < warmth(night.windowColor));
  // Night keeps enough fill and key light to inspect terrain and objects.
  assert.ok(night.ambientIntensity >= 1.4);
  assert.ok(night.sunlightIntensity >= 2.1);
  assert.ok(night.rimIntensity >= 1.3);
});

test('changing time of day preserves objects, view, bookmarks and redo state', () => {
  const store = createStore(createProject(42));
  paint(store);
  store.project.name = 'Kept planet';
  store.project.view = { x: 0.4, y: 1.2, zoom: 1.35 };
  store.addBookmark('Kept view', store.project.view);
  store.undo();
  assert.equal(store.canRedo, true);
  const before = structuredClone({
    objects: store.project.objects,
    view: store.project.view,
    bookmarks: store.project.bookmarks,
  });
  for (const mode of TIME_OF_DAY_IDS) {
    store.project.settings.timeOfDay = mode;
    assert.deepEqual({
      objects: store.project.objects,
      view: store.project.view,
      bookmarks: store.project.bookmarks,
    }, before);
    assert.equal(store.canRedo, true);
  }
});

test('standalone HTML preserves each saved time of day exactly', () => {
  for (const mode of TIME_OF_DAY_IDS) {
    const project = createProject(9);
    project.settings.timeOfDay = mode;
    const html = buildHTML(project, '', 'en');
    const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(saved, project);
    assert.equal(saved.settings.timeOfDay, mode);
  }
});

test('time-of-day controls and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'timeOfDay'), '时段');
  assert.equal(t('en', 'timeOfDay'), 'Time of day');
  assert.equal(t('zh-CN', 'day'), '白天');
  assert.equal(t('en', 'day'), 'Day');
  assert.equal(t('zh-CN', 'dusk'), '黄昏');
  assert.equal(t('en', 'dusk'), 'Dusk');
  assert.equal(t('zh-CN', 'night'), '夜晚');
  assert.equal(t('en', 'night'), 'Night');
  assert.equal(t('en', 'timeOfDayChanged', { time: 'Night' }), 'Switched to the Night scene.');
});
