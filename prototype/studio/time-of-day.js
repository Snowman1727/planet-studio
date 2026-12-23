import * as THREE from 'three';

export const TIME_OF_DAY_IDS = Object.freeze(['day', 'dusk', 'night']);
export const LIGHT_LIMITS = Object.freeze({
  azimuth: Object.freeze({ min: -180, max: 180 }),
  elevation: Object.freeze({ min: 5, max: 85 }),
  intensity: Object.freeze({ min: 0.25, max: 8 }),
});

const DEFAULT_LIGHT_AZIMUTH = -31;
const DEFAULT_LIGHT_ELEVATION = 46;

const PRESETS = Object.freeze({
  day: Object.freeze({
    sky: 0xa9e6f3,
    exposure: 1.22,
    ambientColor: 0xd6fff2,
    ambientGround: 0x223342,
    ambientIntensity: 2.8,
    sunlightColor: 0xfff4d6,
    sunlightIntensity: 4.1,
    rimColor: 0x8cf0d0,
    rimIntensity: 2.2,
    starColor: 0xabcbbf,
    starOpacity: 0.015,
    starSize: 0.014,
    windowColor: 0xa9b6b3,
  }),
  dusk: Object.freeze({
    sky: 0xb96359,
    exposure: 1.05,
    ambientColor: 0xffc48a,
    ambientGround: 0x49344d,
    ambientIntensity: 1.9,
    sunlightColor: 0xff9d62,
    sunlightIntensity: 3.25,
    rimColor: 0x7d8ee7,
    rimIntensity: 1.75,
    starColor: 0xffd9a8,
    starOpacity: 0.3,
    starSize: 0.024,
    windowColor: 0xe0a05c,
  }),
  night: Object.freeze({
    sky: 0x07111f,
    exposure: 0.82,
    ambientColor: 0x6f8fca,
    ambientGround: 0x111b31,
    ambientIntensity: 1.65,
    sunlightColor: 0xa9c9ff,
    sunlightIntensity: 2.35,
    rimColor: 0x5d78be,
    rimIntensity: 1.45,
    starColor: 0xd7e7ff,
    starOpacity: 0.88,
    starSize: 0.038,
    windowColor: 0xffb347,
  }),
});

export function isTimeOfDay(value) {
  return typeof value === 'string' && Object.hasOwn(PRESETS, value);
}

export function timeOfDaySky(mode) {
  if (!isTimeOfDay(mode)) throw new TypeError('Invalid time of day');
  return PRESETS[mode].sky;
}

export function lightingDefaults(mode) {
  if (!isTimeOfDay(mode)) throw new TypeError('Invalid time of day');
  return {
    azimuth: DEFAULT_LIGHT_AZIMUTH,
    elevation: DEFAULT_LIGHT_ELEVATION,
    intensity: PRESETS[mode].sunlightIntensity,
  };
}

export function parseLighting(value) {
  const keys = value && typeof value === 'object' && !Array.isArray(value)
    ? Object.keys(value).sort()
    : [];
  if (keys.length !== 3 || keys[0] !== 'azimuth' || keys[1] !== 'elevation' || keys[2] !== 'intensity' ||
      !keys.every((key) => Number.isFinite(value[key]) &&
        value[key] >= LIGHT_LIMITS[key].min && value[key] <= LIGHT_LIMITS[key].max)) {
    throw new TypeError('Invalid lighting');
  }
  return { azimuth: value.azimuth, elevation: value.elevation, intensity: value.intensity };
}

export function resolveLighting(mode, override) {
  const defaults = lightingDefaults(mode);
  return override === undefined ? defaults : parseLighting(override);
}

export function applyLighting(light, value) {
  const lighting = parseLighting(value);
  const azimuth = THREE.MathUtils.degToRad(lighting.azimuth);
  const elevation = THREE.MathUtils.degToRad(lighting.elevation);
  const horizontal = Math.cos(elevation);
  light.position.set(
    horizontal * Math.sin(azimuth),
    Math.sin(elevation),
    horizontal * Math.cos(azimuth),
  );
  light.intensity = lighting.intensity;
}

export function applyTimeOfDay(mode, parts) {
  if (!isTimeOfDay(mode)) throw new TypeError('Invalid time of day');
  const preset = PRESETS[mode];
  const { renderer, scene, ambient, light, rim, stars, windowMaterial } = parts;
  scene.background = new THREE.Color(preset.sky);
  renderer.toneMappingExposure = preset.exposure;
  ambient.color.setHex(preset.ambientColor);
  ambient.groundColor.setHex(preset.ambientGround);
  ambient.intensity = preset.ambientIntensity;
  light.color.setHex(preset.sunlightColor);
  applyLighting(light, lightingDefaults(mode));
  rim.color.setHex(preset.rimColor);
  rim.intensity = preset.rimIntensity;
  stars.material.color.setHex(preset.starColor);
  stars.material.opacity = preset.starOpacity;
  stars.material.size = preset.starSize;
  stars.material.needsUpdate = true;
  windowMaterial.color.setHex(preset.windowColor);
  return preset;
}
