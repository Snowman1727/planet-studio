import * as THREE from 'three';

export const BACKGROUND_IDS = Object.freeze(['solid', 'stars', 'transparent']);
export const STARRY_SKY = 0x050b18;

const STARRY_STARS = Object.freeze({
  color: 0xe8f4ff,
  opacity: 0.94,
  size: 0.055,
});

export function isBackground(value) {
  return typeof value === 'string' && BACKGROUND_IDS.includes(value);
}

export function parseBackground(value) {
  if (!isBackground(value)) throw new TypeError('Invalid background');
  return value;
}

export function applyBackground(mode, { scene, stars, solidSky }) {
  const background = parseBackground(mode);
  if (background === 'solid') {
    scene.background = new THREE.Color(solidSky);
    stars.material.opacity = 0;
  } else if (background === 'stars') {
    scene.background = new THREE.Color(STARRY_SKY);
    stars.material.color.setHex(STARRY_STARS.color);
    stars.material.opacity = STARRY_STARS.opacity;
    stars.material.size = STARRY_STARS.size;
  } else {
    scene.background = null;
    stars.material.opacity = 0;
  }
  stars.material.needsUpdate = true;
  return background;
}

export function starsVisible(background, _timeOfDay, _presenting) {
  return parseBackground(background) === 'stars';
}
