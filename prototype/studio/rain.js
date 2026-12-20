export const RAIN_LIMITS = Object.freeze({
  intensity: Object.freeze({ min: 20, max: 100 }),
});

const FALL_HEIGHT = 7.8;
const FALL_TOP = 3.9;
const FALL_SPEED = 0.16;

export function rainDefaults() {
  return { enabled: false, intensity: 60 };
}

export function parseRain(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      Object.keys(value).some((key) => !['enabled', 'intensity'].includes(key)) ||
      typeof value.enabled !== 'boolean' ||
      !Number.isInteger(value.intensity) ||
      value.intensity < RAIN_LIMITS.intensity.min ||
      value.intensity > RAIN_LIMITS.intensity.max) {
    throw new TypeError('Invalid rain settings');
  }
  return { enabled: value.enabled, intensity: value.intensity };
}

export function resolveRain(value) {
  return value === undefined ? rainDefaults() : parseRain(value);
}

export function rainCount(intensity) {
  if (!Number.isInteger(intensity) || intensity < RAIN_LIMITS.intensity.min ||
      intensity > RAIN_LIMITS.intensity.max) {
    throw new TypeError('Invalid rain intensity');
  }
  return Math.round(24 + (intensity - RAIN_LIMITS.intensity.min) * 1.8);
}

function hash(value) {
  let n = value >>> 0;
  n = Math.imul(n ^ n >>> 16, 0x21f0aaad);
  n = Math.imul(n ^ n >>> 15, 0x735a2d97);
  return ((n ^ n >>> 15) >>> 0) / 4294967296;
}

function unit(vector) {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length);
}

export function rainDrops(seed, count) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295 ||
      !Number.isInteger(count) || count < 0 || count > 1000) {
    throw new TypeError('Invalid rain layout');
  }
  return Array.from({ length: count }, (_, index) => {
    const base = (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
    const direction = unit([
      -0.16 - hash(base + 17) * 0.18,
      -1,
      0.04 + (hash(base + 31) - 0.5) * 0.2,
    ]);
    return {
      direction,
      phase: hash(base + 43),
      speed: 0.82 + hash(base + 59) * 0.54,
      length: 0.16 + hash(base + 71) * 0.2,
      anchor: [
        -3.65 + hash(base + 83) * 7.3,
        -3.25 + hash(base + 97) * 6.5,
      ],
      drift: 0.2 + hash(base + 109) * 0.28,
    };
  });
}

export function rainSegment(drop, elapsed) {
  if (!drop || !Array.isArray(drop.direction) || drop.direction.length !== 3 ||
      !drop.direction.every(Number.isFinite) ||
      !Array.isArray(drop.anchor) || drop.anchor.length !== 2 ||
      !drop.anchor.every(Number.isFinite) ||
      !Number.isFinite(drop.phase) ||
      !Number.isFinite(drop.speed) ||
      !Number.isFinite(drop.length) ||
      !Number.isFinite(drop.drift) ||
      !Number.isFinite(elapsed)) {
    throw new TypeError('Invalid rain drop');
  }
  const travel = ((drop.phase + elapsed * drop.speed * FALL_SPEED) % 1 + 1) % 1;
  const x = drop.anchor[0] + drop.drift * travel;
  const y = FALL_TOP - travel * FALL_HEIGHT;
  const z = drop.anchor[1] + drop.drift * 0.18 * travel;
  return [
    [x, y, z],
    [
      x + drop.direction[0] * drop.length,
      y + drop.direction[1] * drop.length,
      z + drop.direction[2] * drop.length,
    ],
  ];
}

export function rainActive({ enabled, presenting, paused, reducedMotion }) {
  return Boolean(enabled && presenting && !paused && !reducedMotion);
}
