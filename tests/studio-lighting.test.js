import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  LIGHT_LIMITS,
  TIME_OF_DAY_IDS,
  applyLighting,
  lightingDefaults,
  parseLighting,
  resolveLighting,
} from '../prototype/studio/time-of-day.js';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import { buildHTML } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

const front = [0, 0, 1];
const customLight = Object.freeze({ azimuth: 120, elevation: 30, intensity: 5.5 });

function paint(store) {
  store.begin('tree', 0.3, 1);
  store.sample(front);
  store.commit();
}

test('missing lighting resolves to the time-of-day preset defaults', () => {
  assert.deepEqual(LIGHT_LIMITS, {
    azimuth: { min: -180, max: 180 },
    elevation: { min: 5, max: 85 },
    intensity: { min: 0.25, max: 8 },
  });
  for (const [mode, intensity] of [['day', 4.1], ['dusk', 3.25], ['night', 2.35]]) {
    assert.deepEqual(lightingDefaults(mode), { azimuth: -31, elevation: 46, intensity });
    assert.deepEqual(resolveLighting(mode), { azimuth: -31, elevation: 46, intensity });
  }
});

test('custom lighting overlays preset defaults without mutating either value', () => {
  const preset = lightingDefaults('night');
  const resolved = resolveLighting('night', customLight);
  assert.deepEqual(resolved, customLight);
  assert.notEqual(resolved, customLight);
  assert.deepEqual(preset, { azimuth: -31, elevation: 46, intensity: 2.35 });
  assert.deepEqual(customLight, { azimuth: 120, elevation: 30, intensity: 5.5 });
});

test('lighting validation rejects incomplete, unknown and out-of-range values', () => {
  for (const value of [
    null,
    [],
    'bright',
    { ...customLight, azimuth: undefined },
    { azimuth: 120, elevation: 30 },
    { ...customLight, exposure: 1 },
    { ...customLight, azimuth: -181 },
    { ...customLight, elevation: 4.9 },
    { ...customLight, elevation: 85.1 },
    { ...customLight, intensity: 0.24 },
    { ...customLight, intensity: 8.01 },
    { ...customLight, intensity: Number.NaN },
    { ...customLight, intensity: Number.POSITIVE_INFINITY },
  ]) {
    assert.throws(() => parseLighting(value), TypeError);
  }
});

test('explicit lighting round-trips in current schema and rejects invalid project values', () => {
  const project = createProject(42);
  project.settings.light = { ...customLight };
  assert.deepEqual(parseProject(JSON.stringify(project)), project);
  for (const value of [
    null,
    { azimuth: 120, elevation: 30 },
    { ...customLight, unknown: true },
    { ...customLight, elevation: 90 },
    { ...customLight, intensity: 0 },
  ]) {
    project.settings.light = value;
    assert.throws(() => parseProject(JSON.stringify(project)), { code: 'invalidProject' });
  }
});

test('applying lighting changes only the main light direction and intensity', () => {
  const light = new THREE.DirectionalLight(0xff8844, 1);
  light.position.set(1, 2, 3);
  applyLighting(light, customLight);
  assert.equal(light.intensity, 5.5);
  assert.ok(Math.abs(light.position.x - 0.75) < 1e-10);
  assert.ok(Math.abs(light.position.y - 0.5) < 1e-10);
  assert.ok(Math.abs(light.position.z + Math.sqrt(3) / 4) < 1e-10);
  assert.equal(light.color.getHex(), 0xff8844);
});

test('store lighting setters cancel drafts, preserve redo state and restore every preset default', () => {
  for (const mode of TIME_OF_DAY_IDS) {
    const store = createStore(createProject(42));
    store.project.settings.timeOfDay = mode;
    paint(store);
    store.undo();
    assert.equal(store.canRedo, true);

    store.begin('tree', 0.3, 1);
    store.sample(front);
    assert.equal(store.active, true);
    assert.equal(store.setLighting(customLight), true);
    assert.equal(store.active, false);
    assert.deepEqual(store.project.settings.light, customLight);
    assert.equal(store.canRedo, true);

    assert.equal(store.resetLighting(), true);
    assert.equal(Object.hasOwn(store.project.settings, 'light'), false);
    assert.equal(store.resetLighting(), false);
    assert.equal(store.canRedo, true);
    assert.deepEqual(resolveLighting(mode, store.project.settings.light), lightingDefaults(mode));
  }
});

test('custom lighting survives environment and time changes with objects, locks, views and bookmarks intact', () => {
  const store = createStore(createProject(42));
  paint(store);
  store.addBookmark('Lighting view', { x: 0.3, y: -0.7, zoom: 1.2 });
  const object = store.project.objects[0];
  store.setObjectLocked(object.id, true);
  store.setLighting(customLight);
  const kept = structuredClone({
    objects: store.project.objects,
    view: store.project.view,
    bookmarks: store.project.bookmarks,
    light: store.project.settings.light,
  });

  for (const [environment, timeOfDay] of [['desert', 'dusk'], ['autumn', 'night'], ['grass', 'day']]) {
    store.project.settings.environment = environment;
    store.project.settings.timeOfDay = timeOfDay;
    assert.deepEqual({
      objects: store.project.objects,
      view: store.project.view,
      bookmarks: store.project.bookmarks,
      light: store.project.settings.light,
    }, kept);
  }
  assert.throws(() => store.setLighting({ ...customLight, azimuth: 181 }), { code: 'invalidProject' });
  assert.deepEqual(store.project.settings.light, customLight);
});

test('standalone HTML preserves exact custom lighting', () => {
  const project = createProject(9);
  project.settings.timeOfDay = 'night';
  project.settings.light = { ...customLight };
  const html = buildHTML(project, '', 'en');
  const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(saved, project);
  assert.deepEqual(saved.settings.light, customLight);
});

test('lighting controls, values and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'lighting'), '主光');
  assert.equal(t('en', 'lighting'), 'Main light');
  assert.equal(t('zh-CN', 'lightAzimuth'), '方位');
  assert.equal(t('en', 'lightAzimuth'), 'Azimuth');
  assert.equal(t('zh-CN', 'lightElevation'), '高度');
  assert.equal(t('en', 'lightElevation'), 'Elevation');
  assert.equal(t('zh-CN', 'lightIntensity'), '强度');
  assert.equal(t('en', 'lightIntensity'), 'Intensity');
  assert.equal(t('zh-CN', 'resetLighting'), '恢复当前时段默认光照');
  assert.equal(t('en', 'resetLighting'), 'Reset to current time-of-day lighting');
  assert.equal(t('zh-CN', 'lightingPreset'), '时段默认');
  assert.equal(t('en', 'lightingPreset'), 'Time-of-day default');
  assert.equal(t('zh-CN', 'lightingCustom'), '自定义');
  assert.equal(t('en', 'lightingCustom'), 'Custom');
  assert.equal(t('zh-CN', 'lightingChanged'), '主光已更新。');
  assert.equal(t('en', 'lightingChanged'), 'Main light updated.');
  assert.equal(t('zh-CN', 'lightingReset'), '已恢复当前时段的默认光照。');
  assert.equal(t('en', 'lightingReset'), 'Current time-of-day lighting restored.');
});

test('lighting panel exposes bounded controls, values and reset action', () => {
  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  assert.match(html, /<fieldset class="lighting-options">/);
  assert.match(html, /id="light-azimuth"[^>]*min="-180"[^>]*max="180"/);
  assert.match(html, /id="light-elevation"[^>]*min="5"[^>]*max="85"/);
  assert.match(html, /id="light-intensity"[^>]*min="0\.25"[^>]*max="8"/);
  assert.match(html, /id="light-azimuth-value"/);
  assert.match(html, /id="light-elevation-value"/);
  assert.match(html, /id="light-intensity-value"/);
  assert.match(html, /id="reset-lighting"[^>]*disabled/);
  assert.match(html, /id="lighting-state"/);
});
