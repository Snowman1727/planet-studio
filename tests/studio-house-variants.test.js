import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import * as assets from '../prototype/studio/assets.js';
import { createProject, createStore, parseProject } from '../prototype/studio/model.js';
import { lineCandidates } from '../prototype/studio/line-brush.js';
import { ringCandidates } from '../prototype/studio/ring-brush.js';

const read = doc => parseProject(JSON.stringify(doc));

test('new cabin strokes mix three saved deterministic variants without changing legacy cabins', () => {
  const a = createStore(createProject(42));
  const b = createStore(createProject(42));
  a.begin('house', 0.7, 1); a.sample([0, 0, 1]); a.commit();
  b.begin('house', 0.7, 1); b.sample([0, 0, 1]); b.commit();
  assert.ok(a.project.objects.length >= 3);
  assert.deepEqual(a.project.objects, b.project.objects);
  assert.deepEqual(new Set(a.project.objects.map(o => o.variant)), new Set([0, 1, 2]));
  const legacy = createProject(7);
  legacy.objects = [{ id: 'old-cabin', type: 'house', direction: [0, 0, 1], scale: 1, heading: 0.2 }];
  const parsed = read(legacy);
  assert.equal(Object.hasOwn(parsed.objects[0], 'variant'), false);
  assert.equal(assets.assetKey(parsed.objects[0]), 'house');
  assert.equal(assets.assetKey({ ...parsed.objects[0], id: 'renamed' }), 'house');
  const modern = read({ ...parsed, objects: parsed.objects.map(o => ({ ...o, variant: 2 })) });
  assert.equal(modern.objects[0].variant, 2);
  assert.equal(assets.assetKey(modern.objects[0]), 'house:2');
  modern.objects[0].variant = 9;
  assert.throws(() => read(modern));
});

test('line and ring cabins persist a deterministic variant and every silhouette stays inside the cabin footprint', () => {
  const line = lineCandidates({ seed: 5, type: 'house', start: [0, 0, 1], end: [0.4, 0, 0.8], spacing: 18 });
  const ring = ringCandidates({ seed: 5, type: 'house', center: [0, 1, 0], radius: 25, spacing: 16 });
  for (const object of [...line.objects, ...ring.objects]) assert.ok([0, 1, 2].includes(object.variant));
  const { parts, materials } = assets.createAssets();
  try {
    const radii = {};
    const signatures = [];
    for (const key of ['house', 'house:1', 'house:2']) {
      const recipe = parts.filter(p => p.key === key);
      assert.ok(recipe.length >= 3, key);
      let radius = 0;
      const signature = [];
      for (const part of recipe) {
        const positions = part.geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const p = new Vector3().fromBufferAttribute(positions, i).applyMatrix4(part.local);
          radius = Math.max(radius, Math.hypot(p.x, p.z));
          assert.ok(p.y >= -0.02 && p.y <= 0.7);
          signature.push(p.x.toFixed(4), p.y.toFixed(4), p.z.toFixed(4));
        }
      }
      radii[key] = radius;
      signatures.push(signature.join(','));
    }
    assert.ok(radii['house:1'] <= radii.house + 1e-6 && radii['house:2'] <= radii.house + 1e-6);
    assert.equal(new Set(signatures).size, 3);
    assert.ok(parts.filter(p => p.key === 'house').every(p => p.type === 'house'));
  } finally {
    new Set(parts.map(p => p.geometry)).forEach(g => g.dispose());
    Object.values(materials).forEach(m => m.dispose());
  }
});
