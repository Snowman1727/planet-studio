const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export const TURNTABLE_LIMITS = Object.freeze({
  speed: Object.freeze({ min: 0, max: 60 }),
  startAngle: Object.freeze({ min: 0, max: 359 }),
});

export function turntableDefaults() {
  return { direction: 'clockwise', speed: 12, startAngle: 0 };
}

export function parseTurntable(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      Object.keys(value).some((key) => !['direction', 'speed', 'startAngle'].includes(key)) ||
      !['clockwise', 'counterclockwise'].includes(value.direction) ||
      !Number.isInteger(value.speed) ||
      value.speed < TURNTABLE_LIMITS.speed.min || value.speed > TURNTABLE_LIMITS.speed.max ||
      !Number.isInteger(value.startAngle) ||
      value.startAngle < TURNTABLE_LIMITS.startAngle.min ||
      value.startAngle > TURNTABLE_LIMITS.startAngle.max) {
    throw new TypeError('Invalid turntable settings');
  }
  return {
    direction: value.direction,
    speed: value.speed,
    startAngle: value.startAngle,
  };
}

export function resolveTurntable(value) {
  return value === undefined ? turntableDefaults() : parseTurntable(value);
}

export function startTurntableAngle(value) {
  return parseTurntable(value).startAngle * DEG;
}

export function advanceTurntableAngle(angle, value, deltaSeconds) {
  if (!Number.isFinite(angle) || !Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
    throw new TypeError('Invalid turntable angle');
  }
  const turntable = parseTurntable(value);
  const sign = turntable.direction === 'clockwise' ? 1 : -1;
  const next = angle + sign * turntable.speed * DEG * deltaSeconds;
  return ((next % TAU) + TAU) % TAU;
}

export function shortestAngleDelta(from, to) {
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    throw new TypeError('Invalid turntable angle');
  }
  const raw = to - from;
  const wrapped = ((raw % TAU) + TAU) % TAU;
  if (wrapped > Math.PI) return wrapped - TAU;
  if (wrapped === Math.PI && raw < 0) return -Math.PI;
  return wrapped;
}

export function turntableActive({ enabled, presenting, paused, reducedMotion }) {
  return Boolean(enabled && presenting && !paused && !reducedMotion);
}
