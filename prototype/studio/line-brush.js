import { Vector3 } from 'three';
import { BRUSHES } from './catalog.js';
import { localizedError } from './i18n.js';

const DEG = Math.PI / 180;
function direction(value) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) throw localizedError('invalidLine');
  const vector = new Vector3().fromArray(value);
  if (!Number.isFinite(vector.length()) || vector.length() < 1e-5) throw localizedError('invalidLine');
  return vector.normalize();
}

export function lineCandidates(options) {
  if (!options || typeof options !== 'object') throw localizedError('invalidLine');
  const { seed, type, spacing } = options;
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295 || typeof type !== 'string' || !Object.hasOwn(BRUSHES, type) ||
      !Number.isInteger(spacing) || spacing < 7 || spacing > 45) throw localizedError('invalidLine');
  const start = direction(options.start), end = direction(options.end);
  const arc = start.angleTo(end);
  if (arc < 0.5 * DEG || arc >= 179.5 * DEG) throw localizedError('lineAmbiguous');
  const axis = new Vector3().crossVectors(start, end).normalize();
  const point = radians => start.clone().applyAxisAngle(axis, radians).normalize().toArray();
  let key = 2166136261;
  for (const char of JSON.stringify([seed, type, start.toArray(), end.toArray(), spacing])) {
    key = Math.imul(key ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  const count = Math.floor(arc / (spacing * DEG) + 1e-9) + 1;
  const objects = Array.from({ length: count }, (_, i) => ({
    id: `line:${seed}:${type}:${key.toString(16)}:${i}`,
    type, direction: point(Math.min(arc, i * spacing * DEG)), scale: 1,
    heading: ((Math.imul(key ^ i, 0x9e3779b1) >>> 0) / 4294967296) * Math.PI * 2,
    ...(type === 'house' ? { variant: (Math.imul(key ^ i, 0x85ebca6b) >>> 0) % 3 } : {}),
  }));
  return { objects, arc, points: Array.from({ length: 65 }, (_, i) => point(arc * i / 64)) };
}
