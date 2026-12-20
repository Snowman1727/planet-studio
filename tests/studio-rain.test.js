import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import {
  RAIN_LIMITS,
  parseRain,
  rainActive,
  rainDefaults,
  rainDrops,
  rainSegment,
  resolveRain,
} from '../prototype/studio/rain.js';
import { buildHTML } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

test('new and legacy projects receive disabled medium rain defaults', () => {
  const project = createProject(42);
  assert.deepEqual(project.settings.rain, { enabled: false, intensity: 60 });
  assert.deepEqual(rainDefaults(), { enabled: false, intensity: 60 });
  assert.deepEqual(resolveRain(undefined), rainDefaults());

  const current = structuredClone(project);
  delete current.settings.rain;
  assert.deepEqual(parseProject(JSON.stringify(current)).settings.rain, rainDefaults());

  const legacy = {
    version: 1,
    generator: 1,
    name: '旧星球',
    seed: 42,
    settings: { snow: true, autoRotate: true },
    view: { x: 0, y: 0 },
    objects: [],
  };
  assert.deepEqual(parseProject(JSON.stringify(legacy)).settings.rain, rainDefaults());
});

test('rain settings reject unknown fields and out-of-range intensity', () => {
  assert.equal(RAIN_LIMITS.intensity.min, 20);
  assert.equal(RAIN_LIMITS.intensity.max, 100);
  for (const intensity of [20, 60, 100]) {
    assert.deepEqual(parseRain({ enabled: true, intensity }), { enabled: true, intensity });
  }
  for (const value of [
    null,
    [],
    {},
    { enabled: 'yes', intensity: 60 },
    { enabled: true, intensity: 19 },
    { enabled: true, intensity: 101 },
    { enabled: true, intensity: 60.5 },
    { enabled: true, intensity: Number.NaN },
    { enabled: true, intensity: 60, density: 1 },
  ]) {
    assert.throws(() => parseRain(value), TypeError);
  }
});

test('rain and snowfall are mutually exclusive in projects and store changes', () => {
  const both = createProject(42);
  both.settings.snow = true;
  both.settings.rain = { enabled: true, intensity: 60 };
  assert.throws(() => parseProject(JSON.stringify(both)), { code: 'invalidProject' });

  const store = createStore(createProject(42));
  assert.equal(store.setRain({ enabled: true, intensity: 75 }), true);
  assert.deepEqual(store.project.settings.rain, { enabled: true, intensity: 75 });
  assert.equal(store.project.settings.snow, false);

  assert.equal(store.setSnow(true), true);
  assert.equal(store.project.settings.snow, true);
  assert.deepEqual(store.project.settings.rain, { enabled: false, intensity: 75 });
});

test('store rain changes cancel drafts without clearing object redo', () => {
  const store = createStore(createProject(42));
  store.begin('tree', 0.28, 0.8);
  store.sample([0, 0, 1]);
  store.commit();
  store.undo();
  assert.equal(store.canRedo, true);

  store.begin('tree', 0.28, 0.8);
  store.sample([0.4, 0, 0.916515139]);
  assert.equal(store.active, true);
  assert.equal(store.setRain({ enabled: true, intensity: 80 }), true);
  assert.equal(store.active, false);
  assert.deepEqual(store.project.settings.rain, { enabled: true, intensity: 80 });
  assert.deepEqual(store.project.settings.snow, false);
  assert.equal(store.canRedo, true);
  assert.equal(store.setRain({ enabled: true, intensity: 80 }), false);
  assert.throws(() => store.setRain({ enabled: true, intensity: 101 }), { code: 'invalidProject' });
});

test('rain layout is deterministic, intensity-scaled and bounded', () => {
  const light = rainDrops(42, 32);
  const heavy = rainDrops(42, 160);
  assert.equal(light.length, 32);
  assert.equal(heavy.length, 160);
  assert.deepEqual(rainDrops(42, 32), light);
  assert.notDeepEqual(rainDrops(43, 32), light);
  for (const drop of heavy) {
    assert.ok(Math.abs(Math.hypot(...drop.direction) - 1) < 1e-10);
    assert.ok(drop.phase >= 0 && drop.phase < 1);
    assert.ok(drop.speed > 0);
    assert.ok(drop.length > 0);
  }

  const first = rainSegment(heavy[0], 1.25);
  assert.deepEqual(rainSegment(heavy[0], 1.25), first);
  assert.equal(first.length, 2);
  assert.ok(first.every((point) => point.every(Number.isFinite)));
  assert.notDeepEqual(rainSegment(heavy[0], 1.4), first);
});

test('rain animates only while presenting and motion is allowed', () => {
  const base = { enabled: true, presenting: true, paused: false, reducedMotion: false };
  assert.equal(rainActive(base), true);
  assert.equal(rainActive({ ...base, enabled: false }), false);
  assert.equal(rainActive({ ...base, presenting: false }), false);
  assert.equal(rainActive({ ...base, paused: true }), false);
  assert.equal(rainActive({ ...base, reducedMotion: true }), false);
});

test('rain settings round-trip in projects and standalone HTML', () => {
  const project = createProject(9);
  project.settings.snow = false;
  project.settings.rain = { enabled: true, intensity: 85 };
  assert.deepEqual(parseProject(JSON.stringify(project)), project);

  const html = buildHTML(project, '', 'en');
  const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(saved, project);
  assert.deepEqual(saved.settings.rain, { enabled: true, intensity: 85 });
});

test('rain controls, exclusion note and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'rain'), '降雨');
  assert.equal(t('en', 'rain'), 'Rain');
  assert.equal(t('zh-CN', 'rainToggle'), '显示降雨');
  assert.equal(t('en', 'rainToggle'), 'Show rain');
  assert.equal(t('zh-CN', 'rainIntensity'), '雨量');
  assert.equal(t('en', 'rainIntensity'), 'Rain intensity');
  assert.equal(t('zh-CN', 'rainChanged'), '降雨已更新。');
  assert.equal(t('en', 'rainChanged'), 'Rain updated.');
  assert.match(t('zh-CN', 'weatherExclusive'), /飘雪/);
  assert.match(t('en', 'weatherExclusive'), /snowfall/i);

  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  assert.match(html, /<fieldset class="weather-options">/);
  assert.match(html, /id="rain-enabled"[^>]*type="checkbox"/);
  assert.match(html, /id="rain-intensity"[^>]*min="20"[^>]*max="100"[^>]*step="1"/);
  assert.match(html, /id="rain-intensity-value"/);
  assert.match(html, /id="weather-note"[^>]*data-i18n="weatherExclusive"/);
});
