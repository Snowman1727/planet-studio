const TAU = Math.PI * 2;

export const SMOKE_PUFFS_PER_SOURCE = 5;

const CHIMNEYS = Object.freeze({
  0: Object.freeze([0.09, 0.425, -0.05]),
  1: Object.freeze([0.065, 0.375, 0]),
  2: Object.freeze([0.09, 0.275, 0]),
});

export function smokeDefaults() {
  return { enabled: true };
}

export function parseSmoke(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      Object.keys(value).some((key) => key !== 'enabled') ||
      typeof value.enabled !== 'boolean') {
    throw new TypeError('Invalid chimney smoke settings');
  }
  return { enabled: value.enabled };
}

export function resolveSmoke(value) {
  return value === undefined ? smokeDefaults() : parseSmoke(value);
}

function hash(value) {
  const x = Math.sin(value * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function idPhase(id) {
  let value = 2166136261;
  for (const char of id) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
  return hash(value);
}

function variantOf(object) {
  return object.type === 'house' && [1, 2].includes(object.variant) ? object.variant : 0;
}

export function smokeSources(objects) {
  if (!Array.isArray(objects)) return [];
  return objects
    .filter((object) => object?.type === 'house')
    .map((object) => {
      const variant = variantOf(object);
      return {
        id: object.id,
        variant,
        direction: [...object.direction],
        anchor: [...CHIMNEYS[variant]],
        scale: object.scale,
        heading: object.heading,
        phase: idPhase(object.id),
      };
    });
}

export function smokePuff(source, index, elapsed) {
  const age = (elapsed / 4.8 + source.phase + index / SMOKE_PUFFS_PER_SOURCE) % 1;
  const drift = 0.008 + age * 0.058;
  const angle = source.phase * TAU + index * 2.17;
  return {
    position: [
      source.anchor[0] + Math.cos(angle) * drift,
      source.anchor[1] + 0.035 + age * 0.3,
      source.anchor[2] + Math.sin(angle) * drift * 0.72,
    ],
    scale: 0.018 + age * 0.046,
    opacity: 0.34 * (1 - age * 0.55),
  };
}

export function smokeActive({ enabled, sourceCount, presenting, paused, reducedMotion }) {
  return Boolean(enabled && sourceCount > 0 && presenting && !paused && !reducedMotion);
}
