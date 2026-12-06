import { Vector3 } from 'three';
import { BRUSHES } from './catalog.js';
import { localizedError } from './i18n.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

export function ringCandidates(options) {
  if (!options || typeof options !== 'object') throw localizedError('invalidRing');
  const { seed, type, center, radius, spacing } = options;
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295 || typeof type !== 'string' || !Object.hasOwn(BRUSHES, type) ||
      !Number.isInteger(radius) || radius < 5 || radius > 75 || !Number.isInteger(spacing) || spacing < 7 || spacing > 45 ||
      !Array.isArray(center) || center.length !== 3 || !center.every(Number.isFinite)) throw localizedError('invalidRing');
  const normal = new Vector3().fromArray(center);
  if (!Number.isFinite(normal.length()) || normal.length() < 1e-5) throw localizedError('invalidRing');
  normal.normalize();
  const r = radius * DEG;
  const ratio = Math.sin(spacing * DEG / 2) / Math.sin(r);
  if (ratio >= 1) throw localizedError('ringTooSparse');
  // Equal phase gaps close the ring while preserving the requested minimum surface separation.
  const count = Math.floor(TAU / (2 * Math.asin(ratio)) + 1e-10);
  if (count < 3) throw localizedError('ringTooSparse');
  const tangent = new Vector3().crossVectors(Math.abs(normal.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), normal).normalize();
  const bitangent = new Vector3().crossVectors(normal, tangent).normalize();
  const point = phase => normal.clone().multiplyScalar(Math.cos(r))
    .addScaledVector(tangent, Math.sin(r) * Math.cos(phase))
    .addScaledVector(bitangent, Math.sin(r) * Math.sin(phase)).normalize().toArray();
  let key = 2166136261;
  for (const char of JSON.stringify([seed, type, normal.toArray(), radius, spacing])) {
    key = Math.imul(key ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  const objects = Array.from({ length: count }, (_, i) => ({
    id: `ring:${seed}:${type}:${key.toString(16)}:${i}`, type, direction: point(TAU * i / count), scale: 1,
    heading: ((Math.imul(key ^ i, 0x9e3779b1) >>> 0) / 4294967296) * TAU,
    ...(type === 'house' ? { variant: (Math.imul(key ^ i, 0x85ebca6b) >>> 0) % 3 } : {}),
  }));
  const points = Array.from({ length: 128 }, (_, i) => point(TAU * i / 128));
  points.push([...points[0]]);
  return { objects, points, radius: r };
}
