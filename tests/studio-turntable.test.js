import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import {
  TURNTABLE_LIMITS,
  advanceTurntableAngle,
  parseTurntable,
  resolveTurntable,
  shortestAngleDelta,
  startTurntableAngle,
  turntableActive,
  turntableDefaults,
} from '../prototype/studio/turntable.js';
import { buildHTML } from '../prototype/studio/export.js';
import { t } from '../prototype/studio/i18n.js';

test('new and legacy projects receive a clockwise twelve-degree turntable', () => {
  const project = createProject(42);
  assert.deepEqual(project.settings.turntable, {
    direction: 'clockwise',
    speed: 12,
    startAngle: 0,
  });
  assert.deepEqual(resolveTurntable(undefined), turntableDefaults());

  const current = structuredClone(project);
  delete current.settings.turntable;
  assert.deepEqual(parseProject(JSON.stringify(current)).settings.turntable, turntableDefaults());

  const legacy = {
    version: 1,
    generator: 1,
    name: '旧星球',
    seed: 42,
    settings: { snow: false, autoRotate: true },
    view: { x: 0, y: 0 },
    objects: [],
  };
  assert.deepEqual(parseProject(JSON.stringify(legacy)).settings.turntable, turntableDefaults());
});

test('turntable settings reject invalid values and unknown fields', () => {
  assert.deepEqual(TURNTABLE_LIMITS.speed, { min: 0, max: 60 });
  assert.deepEqual(TURNTABLE_LIMITS.startAngle, { min: 0, max: 359 });
  for (const direction of ['clockwise', 'counterclockwise']) {
    for (const speed of [0, 12, 60]) {
      for (const startAngle of [0, 180, 359]) {
        assert.deepEqual(
          parseTurntable({ direction, speed, startAngle }),
          { direction, speed, startAngle },
        );
      }
    }
  }
  for (const value of [
    null,
    [],
    {},
    { direction: 'left', speed: 12, startAngle: 0 },
    { direction: 'clockwise', speed: -1, startAngle: 0 },
    { direction: 'clockwise', speed: 61, startAngle: 0 },
    { direction: 'clockwise', speed: 12.5, startAngle: 0 },
    { direction: 'clockwise', speed: 12, startAngle: -1 },
    { direction: 'clockwise', speed: 12, startAngle: 360 },
    { direction: 'clockwise', speed: 12, startAngle: 12.5 },
    { direction: 'clockwise', speed: 12, startAngle: 0, loop: true },
  ]) {
    assert.throws(() => parseTurntable(value), TypeError);
  }
  const project = createProject(42);
  project.settings.turntable.speed = 61;
  assert.throws(() => parseProject(JSON.stringify(project)), { code: 'invalidProject' });
});

test('store turntable changes cancel drafts without clearing object redo', () => {
  const store = createStore(createProject(42));
  store.begin('tree', 0.28, 0.8);
  store.sample([0, 0, 1]);
  store.commit();
  store.undo();
  assert.equal(store.canRedo, true);

  store.begin('tree', 0.28, 0.8);
  store.sample([0.4, 0, 0.916515139]);
  assert.equal(store.active, true);
  assert.equal(store.setTurntable({
    direction: 'counterclockwise',
    speed: 24,
    startAngle: 90,
  }), true);
  assert.equal(store.active, false);
  assert.deepEqual(store.project.settings.turntable, {
    direction: 'counterclockwise',
    speed: 24,
    startAngle: 90,
  });
  assert.equal(store.canRedo, true);
  assert.equal(store.setTurntable({
    direction: 'counterclockwise',
    speed: 24,
    startAngle: 90,
  }), false);
  assert.throws(() => store.setTurntable({
    direction: 'counterclockwise',
    speed: 24,
    startAngle: 360,
  }), { code: 'invalidProject' });
});

test('turntable angle honors direction, speed and starting pose', () => {
  const clockwise = { direction: 'clockwise', speed: 12, startAngle: 90 };
  const counterclockwise = { ...clockwise, direction: 'counterclockwise' };
  assert.equal(startTurntableAngle(clockwise), Math.PI / 2);
  assert.ok(Math.abs(advanceTurntableAngle(0, clockwise, 2) - Math.PI * 2 / 15) < 1e-12);
  assert.ok(Math.abs(advanceTurntableAngle(0, counterclockwise, 2) - (Math.PI * 2 - Math.PI * 2 / 15)) < 1e-12);
  assert.equal(advanceTurntableAngle(1, { ...clockwise, speed: 0 }, 10), 1);
  assert.throws(() => advanceTurntableAngle(0, clockwise, -1), TypeError);
});

test('turntable interpolation stays continuous across a full revolution', () => {
  const epsilon = 0.01;
  assert.ok(Math.abs(shortestAngleDelta(Math.PI * 2 - epsilon, epsilon) - epsilon * 2) < 1e-12);
  assert.ok(Math.abs(shortestAngleDelta(epsilon, Math.PI * 2 - epsilon) + epsilon * 2) < 1e-12);
  assert.ok(Math.abs(shortestAngleDelta(0, Math.PI) - Math.PI) < 1e-12);
  assert.ok(Math.abs(shortestAngleDelta(0, -Math.PI) + Math.PI) < 1e-12);
});

test('turntable animates only while presenting and motion is allowed', () => {
  const base = { enabled: true, presenting: true, paused: false, reducedMotion: false };
  assert.equal(turntableActive(base), true);
  assert.equal(turntableActive({ ...base, enabled: false }), false);
  assert.equal(turntableActive({ ...base, presenting: false }), false);
  assert.equal(turntableActive({ ...base, paused: true }), false);
  assert.equal(turntableActive({ ...base, reducedMotion: true }), false);
});

test('turntable settings round-trip in projects and standalone HTML', () => {
  const project = createProject(9);
  project.settings.autoRotate = false;
  project.settings.turntable = {
    direction: 'counterclockwise',
    speed: 36,
    startAngle: 270,
  };
  assert.deepEqual(parseProject(JSON.stringify(project)), project);

  const html = buildHTML(project, '', 'en');
  const saved = JSON.parse(html.match(/<script id="planet-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(saved, project);
  assert.deepEqual(saved.settings.turntable, project.settings.turntable);
});

test('turntable controls and status copy are bilingual', () => {
  assert.equal(t('zh-CN', 'turntable'), '展示转台');
  assert.equal(t('en', 'turntable'), 'Display turntable');
  assert.equal(t('zh-CN', 'turntableDirection'), '旋转方向');
  assert.equal(t('en', 'turntableDirection'), 'Direction');
  assert.equal(t('zh-CN', 'clockwise'), '顺时针');
  assert.equal(t('en', 'clockwise'), 'Clockwise');
  assert.equal(t('zh-CN', 'counterclockwise'), '逆时针');
  assert.equal(t('en', 'counterclockwise'), 'Counterclockwise');
  assert.equal(t('zh-CN', 'turntableSpeed'), '旋转速度');
  assert.equal(t('en', 'turntableSpeed'), 'Rotation speed');
  assert.equal(t('zh-CN', 'turntableStart'), '起始姿态');
  assert.equal(t('en', 'turntableStart'), 'Starting pose');
  assert.equal(t('zh-CN', 'turntableChanged'), '展示转台已更新。');
  assert.equal(t('en', 'turntableChanged'), 'Turntable updated.');

  const html = readFileSync(new URL('../prototype/index.html', import.meta.url), 'utf8');
  assert.match(html, /<fieldset class="turntable-options">/);
  assert.match(html, /id="rotation-setting"[^>]*type="checkbox"/);
  assert.match(html, /name="turntable-direction"[^>]*value="clockwise"/);
  assert.match(html, /name="turntable-direction"[^>]*value="counterclockwise"/);
  assert.match(html, /id="turntable-speed"[^>]*min="0"[^>]*max="60"[^>]*step="1"/);
  assert.match(html, /id="turntable-start"[^>]*min="0"[^>]*max="359"[^>]*step="1"/);
  assert.match(html, /id="turntable-speed-value"/);
  assert.match(html, /id="turntable-start-value"/);
});
