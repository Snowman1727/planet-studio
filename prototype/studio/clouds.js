export const CLOUD_LIMITS = Object.freeze({
  count: Object.freeze({ min: 4, max: 24 }),
});

export function cloudDefaults() {
  return { enabled: true, count: 12 };
}

export function parseClouds(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      Object.keys(value).some((key) => !['enabled', 'count'].includes(key)) ||
      typeof value.enabled !== 'boolean' ||
      !Number.isInteger(value.count) ||
      value.count < CLOUD_LIMITS.count.min || value.count > CLOUD_LIMITS.count.max) {
    throw new TypeError('Invalid cloud settings');
  }
  return { enabled: value.enabled, count: value.count };
}

export function resolveClouds(value) {
  return value === undefined ? cloudDefaults() : parseClouds(value);
}

function hash(value) {
  const x = Math.sin(value * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function cloudAnchors(seed, count) {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const phase = hash(seed + 211) * Math.PI * 2;

  return Array.from({ length: count }, (_, index) => {
    const base = seed + index * 137;
    const y = -0.62 + hash(base + 17) * 1.24;
    const angle = phase + index * goldenAngle + (hash(base + 29) - 0.5) * 0.45;
    const radial = Math.sqrt(1 - y * y);
    return {
      direction: [
        radial * Math.cos(angle),
        y,
        radial * Math.sin(angle),
      ],
      scale: 0.7 + hash(base + 41) * 0.55,
    };
  });
}
