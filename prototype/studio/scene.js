import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { BRUSHES } from './catalog.js';
import { resolvePalette } from './colors.js';
import { createAssets, assetKey } from './assets.js';
import { localizedError } from './i18n.js';
import { imageOptions, fitImageDistance } from './export.js';
import { cameraDistance, clampZoom } from './view.js';
import { applyLighting, applyTimeOfDay, resolveLighting, timeOfDaySky } from './time-of-day.js';
import { applyBackground, parseBackground, starsVisible } from './background.js';
import { cloudAnchors } from './clouds.js';
import { SMOKE_PUFFS_PER_SOURCE, smokeActive, smokePuff, smokeSources } from './smoke.js';
import { RAIN_LIMITS, rainActive, rainCount, rainDrops, rainSegment } from './rain.js';
import {
  advanceTurntableAngle,
  shortestAngleDelta,
  startTurntableAngle,
  turntableActive,
} from './turntable.js';

const RADIUS = 2.08;
const CLOUD_RADIUS = 2.62;
const UP = new THREE.Vector3(0, 1, 0);
const TAU = Math.PI * 2;
const CLOUD_PUFFS = Object.freeze([
  { x: 0, y: 0, z: 0, sx: 0.32, sy: 0.2, sz: 0.24, rotation: 0.1 },
  { x: 0.24, y: -0.02, z: 0.04, sx: 0.24, sy: 0.15, sz: 0.18, rotation: 1.1 },
  { x: -0.22, y: 0.01, z: -0.08, sx: 0.21, sy: 0.14, sz: 0.18, rotation: 2.4 },
  { x: 0.05, y: 0.04, z: 0.22, sx: 0.18, sy: 0.12, sz: 0.16, rotation: 0.7 },
]);

export function createScene(canvas, initial, { onError = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const world = new THREE.Group();
  scene.add(world);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  camera.position.set(0, 0, 10);
  const noise = new ImprovedNoise();
  let doc = initial;
  let terrainSeed = doc.seed;
  let environment = doc.settings.environment || 'snow';
  let timeOfDay = doc.settings.timeOfDay || 'day';
  let background = parseBackground(doc.settings.background ?? 'solid');
  let colorsKey = JSON.stringify(doc.settings.colors ?? {});
  let theme = resolvePalette(doc.settings);
  let disposed = false;
  let contextAvailable = true;
  let visible = true;
  let presenting = false;
  let paused = false;
  let dirty = true;
  let time = 0;
  let previous = performance.now();
  let turntableKey = JSON.stringify(doc.settings.turntable);
  let turntableAngle = startTurntableAngle(doc.settings.turntable);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const target = { ...doc.view };
  target.zoom = clampZoom(target.zoom);
  world.rotation.set(target.x, target.y + turntableAngle, -0.04);

  const ambient = new THREE.HemisphereLight(0xd6fff2, 0x223342, 2.5);
  const light = new THREE.DirectionalLight(0xf3f8ff, 3.5);
  light.position.set(-3, 6, 5);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.camera.left = light.shadow.camera.bottom = -4;
  light.shadow.camera.right = light.shadow.camera.top = 4;
  light.shadow.normalBias = 0.035;
  const rim = new THREE.DirectionalLight(0x93efd6, 2.1);
  rim.position.set(4, 1, -3);
  scene.add(ambient, light, rim);

  function height(direction) {
    const offset = (terrainSeed % 997) / 37;
    const broad = noise.noise(direction.x * 2.4 + offset, direction.y * 2.4, direction.z * 2.4);
    const hill = Math.max(0, noise.noise(direction.x * 4 + 4, direction.y * 4 + offset, direction.z * 4));
    return RADIUS + broad * 0.065 + hill * hill * 0.12;
  }
  const surface = new THREE.IcosahedronGeometry(1, 20);
  const land = new THREE.Mesh(surface, new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.88,
  }));
  land.receiveShadow = true;
  world.add(land);
  const normal = new THREE.Vector3();
  function buildTerrain() {
    const raw = new THREE.IcosahedronGeometry(1, 20);
    const positions = raw.getAttribute('position');
    const colors = new Float32Array(positions.count * 3);
    const base = new THREE.Color(theme.land);
    const shade = new THREE.Color(theme.shade);
    const tint = new THREE.Color();
    for (let i = 0; i < positions.count; i += 3) {
      normal.fromBufferAttribute(positions, i).normalize();
      const n = noise.noise(normal.x * 18 + terrainSeed % 100, normal.y * 18, normal.z * 18);
      tint.copy(shade).lerp(base, 0.65 + n * 0.18);
      for (let j = 0; j < 3; j++) {
        normal.fromBufferAttribute(positions, i + j).normalize();
        normal.multiplyScalar(height(normal));
        positions.setXYZ(i + j, normal.x, normal.y, normal.z);
        tint.toArray(colors, (i + j) * 3);
      }
    }
    raw.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    raw.computeVertexNormals();
    land.geometry.dispose();
    land.geometry = raw;
  }
  buildTerrain();

  const { parts, materials } = createAssets();
  function applyEnvironment() {
    theme = resolvePalette(doc.settings);
    ambient.color.setHex(theme.ambient);
    ambient.groundColor.setHex(theme.groundLight);
    light.color.setHex(theme.sunlight);
    rim.color.setHex(theme.rim);
    for (const name of ['pine', 'tip', 'leaf', 'leafTip', 'rock', 'petals', 'petalsAlt', 'mushroom']) {
      materials[name].color.setHex(theme[name]);
    }
  }
  applyEnvironment();
  let capacity = 0;
  const objectTransform = new THREE.Object3D();
  const placed = new THREE.Matrix4();
  const matrix = new THREE.Matrix4();
  let instanceIds = {};
  function syncObjects() {
    if (doc.objects.length > capacity) {
      capacity = Math.min(2000, Math.max(64, 2 ** Math.ceil(Math.log2(doc.objects.length || 1))));
      for (const p of parts) {
        if (p.mesh) { world.remove(p.mesh); p.mesh.dispose(); }
        p.mesh = new THREE.InstancedMesh(p.geometry, p.mat, capacity);
        p.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        p.mesh.castShadow = p.mesh.receiveShadow = true;
        world.add(p.mesh);
      }
    }
    const counts = Object.fromEntries(parts.map(p => [p.key, 0]));
    instanceIds = Object.fromEntries(parts.map(p => [p.key, []]));
    for (const object of doc.objects) {
      normal.fromArray(object.direction).normalize();
      objectTransform.position.copy(normal).multiplyScalar(height(normal) - 0.012);
      objectTransform.quaternion.setFromUnitVectors(UP, normal);
      objectTransform.rotateY(object.heading);
      objectTransform.scale.setScalar(object.scale);
      objectTransform.updateMatrix();
      placed.copy(objectTransform.matrix);
      const key = assetKey(object);
      const n = counts[key]++;
      instanceIds[key].push(object.id);
      for (const p of parts) {
        if (p.key === key) p.mesh.setMatrixAt(n, matrix.multiplyMatrices(placed, p.local));
      }
    }
    for (const p of parts) {
      if (!p.mesh) continue;
      p.mesh.count = counts[p.key];
      p.mesh.visible = !p.snow || environment === 'snow';
      p.mesh.instanceMatrix.needsUpdate = true;
      p.mesh.computeBoundingSphere();
    }
    dirty = true;
  }
  syncObjects();

  const starPositions = new Float32Array(540 * 3);
  for (let i = 0; i < 540; i++) {
    starPositions[i * 3] = Math.sin(i * 79.17) * 18;
    starPositions[i * 3 + 1] = Math.cos(i * 91.13) * 13;
    starPositions[i * 3 + 2] = -8 - (i % 13);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xabcbbf, size: 0.022, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(stars);
  const sceneParts = { renderer, scene, ambient, light, rim, stars, windowMaterial: materials.window };
  applyTimeOfDay(timeOfDay, sceneParts);
  applyBackground(background, { scene, stars, solidSky: timeOfDaySky(timeOfDay) });
  renderer.setClearColor(0x000000, background === 'transparent' ? 0 : 1);
  applyLighting(light, resolveLighting(timeOfDay, doc.settings.light));
  const snowPositions = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i++) {
    snowPositions[i * 3] = Math.sin(i * 13.31) * 3.5;
    snowPositions[i * 3 + 1] = Math.cos(i * 27.51) * 3.2;
    snowPositions[i * 3 + 2] = Math.sin(i * 19.71) * 3.5;
  }
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snow = new THREE.Points(snowGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.018, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(snow);
  const maxRainDrops = rainCount(RAIN_LIMITS.intensity.max);
  const rainPositions = new Float32Array(maxRainDrops * 6);
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({
    color: 0xc7e8f5,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    toneMapped: false,
  }));
  rain.frustumCulled = false;
  rain.renderOrder = 3;
  scene.add(rain);
  let rainData = [];
  let rainKey = '';
  let rainTime = 0;
  function updateRainGeometry(elapsed = rainTime) {
    for (let index = 0; index < rainData.length; index++) {
      const [start, end] = rainSegment(rainData[index], elapsed);
      rainPositions.set(start, index * 6);
      rainPositions.set(end, index * 6 + 3);
    }
    rainGeometry.setDrawRange(0, rainData.length * 2);
    rainGeometry.attributes.position.needsUpdate = true;
    rainGeometry.computeBoundingSphere();
  }
  function syncRain() {
    const settings = doc.settings.rain;
    const nextKey = `${doc.seed}:${settings.intensity}`;
    if (nextKey !== rainKey) {
      rainKey = nextKey;
      rainData = rainDrops(doc.seed, rainCount(settings.intensity));
    }
    rain.visible = settings.enabled;
    updateRainGeometry();
    dirty = true;
  }
  syncRain();

  const cloudGeometry = new THREE.IcosahedronGeometry(1, 1);
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xeef7f6,
    emissive: 0x8fa7a3,
    emissiveIntensity: 0.12,
    flatShading: true,
    roughness: 1,
  });
  const clouds = new THREE.InstancedMesh(cloudGeometry, cloudMaterial, 24 * CLOUD_PUFFS.length);
  clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  clouds.frustumCulled = false;
  clouds.castShadow = false;
  clouds.receiveShadow = false;
  world.add(clouds);
  const cloudDirection = new THREE.Vector3();
  const cloudTangent = new THREE.Vector3();
  const cloudBitangent = new THREE.Vector3();
  const cloudPosition = new THREE.Vector3();
  const cloudTransform = new THREE.Object3D();
  function syncClouds() {
    const settings = doc.settings.clouds;
    let index = 0;
    clouds.visible = settings.enabled;
    for (const anchor of cloudAnchors(doc.seed, settings.count)) {
      cloudDirection.fromArray(anchor.direction).normalize();
      cloudPosition.copy(cloudDirection).multiplyScalar(CLOUD_RADIUS + (anchor.scale - 0.975) * 0.08);
      cloudTangent.crossVectors(Math.abs(cloudDirection.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP, cloudDirection).normalize();
      cloudBitangent.crossVectors(cloudDirection, cloudTangent).normalize();
      for (const puff of CLOUD_PUFFS) {
        cloudTransform.position.copy(cloudPosition)
          .addScaledVector(cloudTangent, puff.x * anchor.scale)
          .addScaledVector(UP, puff.y * anchor.scale)
          .addScaledVector(cloudBitangent, puff.z * anchor.scale);
        cloudTransform.quaternion.setFromUnitVectors(UP, cloudDirection);
        cloudTransform.rotateY(puff.rotation);
        cloudTransform.scale.set(puff.sx * anchor.scale, puff.sy * anchor.scale, puff.sz * anchor.scale);
        cloudTransform.updateMatrix();
        clouds.setMatrixAt(index++, cloudTransform.matrix);
      }
    }
    clouds.count = index;
    clouds.instanceMatrix.needsUpdate = true;
    clouds.computeBoundingSphere();
    dirty = true;
  }
  syncClouds();

  const smokeGeometry = new THREE.IcosahedronGeometry(1, 1);
  const smokeMaterial = new THREE.MeshBasicMaterial({
    color: 0xdde8e4,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    toneMapped: false,
  });
  const smoke = new THREE.InstancedMesh(
    smokeGeometry,
    smokeMaterial,
    2000 * SMOKE_PUFFS_PER_SOURCE,
  );
  smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  smoke.frustumCulled = false;
  smoke.renderOrder = 2;
  smoke.visible = false;
  world.add(smoke);
  let smokeSourceData = [];
  let smokeTime = 0;
  const smokeTransform = new THREE.Object3D();
  const smokeOrigin = new THREE.Vector3();
  const smokeDirection = new THREE.Vector3();
  const smokeLocal = new THREE.Vector3();
  const smokeQuaternion = new THREE.Quaternion();
  const smokeHeadingQuaternion = new THREE.Quaternion();
  function updateSmokeMatrices(elapsed) {
    let index = 0;
    for (const source of smokeSourceData) {
      smokeDirection.fromArray(source.direction).normalize();
      smokeOrigin.copy(smokeDirection).multiplyScalar(height(smokeDirection) - 0.012);
      smokeQuaternion.setFromUnitVectors(UP, smokeDirection);
      smokeHeadingQuaternion.setFromAxisAngle(UP, source.heading);
      smokeQuaternion.multiply(smokeHeadingQuaternion);
      for (let puffIndex = 0; puffIndex < SMOKE_PUFFS_PER_SOURCE; puffIndex++) {
        const puff = smokePuff(source, puffIndex, elapsed);
        smokeLocal.fromArray(puff.position).multiplyScalar(source.scale).applyQuaternion(smokeQuaternion);
        smokeTransform.position.copy(smokeOrigin).add(smokeLocal);
        smokeTransform.quaternion.copy(smokeQuaternion);
        smokeTransform.scale.setScalar(puff.scale * source.scale);
        smokeTransform.updateMatrix();
        smoke.setMatrixAt(index++, smokeTransform.matrix);
      }
    }
    smoke.instanceMatrix.needsUpdate = true;
  }
  function syncSmoke() {
    smokeSourceData = smokeSources(doc.objects);
    const enabled = doc.settings.smoke.enabled && smokeSourceData.length > 0;
    smoke.visible = enabled;
    smoke.count = enabled ? smokeSourceData.length * SMOKE_PUFFS_PER_SOURCE : 0;
    if (enabled) updateSmokeMatrices(smokeTime);
    dirty = true;
  }
  syncSmoke();

  const ringGeometry = new THREE.BufferGeometry();
  const ringPoints = new Float32Array(97 * 3);
  ringGeometry.setAttribute('position', new THREE.BufferAttribute(ringPoints, 3));
  const ring = new THREE.Line(ringGeometry, new THREE.LineBasicMaterial({ color: 0xa3f3d6, depthTest: true, transparent: true, opacity: 0.95 }));
  ring.visible = false;
  world.add(ring);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tangent = new THREE.Vector3();
  const bitangent = new THREE.Vector3();
  const ringNormal = new THREE.Vector3();
  const point = new THREE.Vector3();
  const selectionPoints = new Float32Array(97 * 3);
  const selectionGeometry = new THREE.BufferGeometry();
  selectionGeometry.setAttribute('position', new THREE.BufferAttribute(selectionPoints, 3));
  const selection = new THREE.Line(selectionGeometry, new THREE.LineBasicMaterial({ color: 0xffd995, depthTest: true }));
  selection.visible = false;
  world.add(selection);
  let selectedId = null;
  const arrangement = new THREE.Group();
  world.add(arrangement);
  function clearLinePreview() {
    for (const child of [...arrangement.children]) {
      arrangement.remove(child);
      if (!child.isInstancedMesh) child.geometry.dispose();
      child.material.dispose();
      child.dispose?.();
    }
  }
  function linePreview(objects = [], points = [], markers = null) {
    clearLinePreview();
    arrangement.visible = !presenting;
    if (points.length) {
      const positions = points.map(direction => {
        const point = new THREE.Vector3().fromArray(direction).normalize();
        return point.multiplyScalar(height(point) + 0.025);
      });
      arrangement.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(positions),
        new THREE.LineBasicMaterial({ color: 0xa3f3d6, depthTest: true })));
    }
    const markerDirections = markers ?? (points.length ? [points[0], ...(points.length > 1 ? [points.at(-1)] : [])] : []);
    const markerPositions = markerDirections.map(direction => {
      const point = new THREE.Vector3().fromArray(direction).normalize();
      return point.multiplyScalar(height(point) + 0.025);
    });
    for (const position of markerPositions) {
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd995 }));
      marker.position.copy(position);
      arrangement.add(marker);
    }
    for (const p of parts) {
      const matching = objects.filter(object => assetKey(object) === p.key);
      if (!matching.length || p.snow && environment !== 'snow') continue;
      const material = p.mat.clone();
      material.transparent = true; material.opacity = 0.48; material.depthWrite = false;
      const mesh = new THREE.InstancedMesh(p.geometry, material, matching.length);
      matching.forEach((object, i) => {
        normal.fromArray(object.direction).normalize();
        objectTransform.position.copy(normal).multiplyScalar(height(normal) - 0.012);
        objectTransform.quaternion.setFromUnitVectors(UP, normal);
        objectTransform.rotateY(object.heading);
        objectTransform.scale.setScalar(object.scale);
        objectTransform.updateMatrix();
        mesh.setMatrixAt(i, matrix.multiplyMatrices(objectTransform.matrix, p.local));
      });
      mesh.computeBoundingSphere();
      arrangement.add(mesh);
    }
    dirty = true;
  }

  function surfaceRing(line, points, direction, radius) {
    line.visible = Boolean(direction) && !presenting;
    if (direction) {
      ringNormal.fromArray(direction).normalize();
      tangent.crossVectors(Math.abs(ringNormal.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP, ringNormal).normalize();
      bitangent.crossVectors(ringNormal, tangent).normalize();
      for (let i = 0; i <= 96; i++) {
        const phi = i / 96 * TAU;
        point.copy(ringNormal).multiplyScalar(Math.cos(radius))
          .addScaledVector(tangent, Math.sin(radius) * Math.cos(phi))
          .addScaledVector(bitangent, Math.sin(radius) * Math.sin(phi)).normalize();
        point.multiplyScalar(height(point) + 0.014);
        point.toArray(points, i * 3);
      }
      line.geometry.attributes.position.needsUpdate = true;
      line.geometry.computeBoundingSphere();
    }
    dirty = true;
  }
  function brush(direction, radius = 0.28, type = 'tree') {
    surfaceRing(ring, ringPoints, direction, radius);
    ring.material.color.setHex(type === 'erase' ? 0xf19590 : type === 'house' ? 0xffd995 : 0xa3f3d6);
  }
  function select(id) {
    selectedId = id;
    const object = doc.objects.find((item) => item.id === id);
    surfaceRing(selection, selectionPoints, object?.direction, object ? BRUSHES[object.type].footprint * object.scale + 0.018 : 0);
  }
  function cast(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    pointer.set((clientX - box.left) / box.width * 2 - 1, -(clientY - box.top) / box.height * 2 + 1);
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    raycaster.setFromCamera(pointer, camera);
  }
  function resize() {
    if (disposed) return;
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    camera.aspect = width / height;
    camera.position.z = cameraDistance(camera.aspect, target.zoom);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; dirty = true; });
  visibility.observe(canvas);
  const contextLost = (event) => {
    event.preventDefault();
    contextAvailable = false;
    renderer.setAnimationLoop(null);
    onError(localizedError('contextLost'));
  };
  const freezeTurntable = () => {
    turntableAngle = world.rotation.y - target.y;
  };
  const motionChange = () => {
    if (motion.matches) freezeTurntable();
    dirty = true;
  };
  canvas.addEventListener('webglcontextlost', contextLost);
  motion.addEventListener('change', motionChange);
  resize();
  renderer.setAnimationLoop((now) => {
    const delta = Math.max(0, Math.min((now - previous) / 1000, 0.05));
    previous = now;
    if (disposed || !visible || document.hidden) return;
    const active = presenting && !paused && !motion.matches;
    if (active) {
      time += delta;
      if (smokeActive({
        enabled: doc.settings.smoke.enabled,
        sourceCount: smokeSourceData.length,
        presenting,
        paused,
        reducedMotion: motion.matches,
      })) {
        smokeTime += delta;
        updateSmokeMatrices(smokeTime);
      }
      if (turntableActive({
        enabled: doc.settings.autoRotate,
        presenting,
        paused,
        reducedMotion: motion.matches,
      })) {
        turntableAngle = advanceTurntableAngle(turntableAngle, doc.settings.turntable, delta);
      }
      clouds.rotation.y += delta * 0.035;
      if (rainActive({
        enabled: doc.settings.rain.enabled,
        presenting,
        paused,
        reducedMotion: motion.matches,
      })) {
        rainTime += delta;
        updateRainGeometry();
      }
      if (doc.settings.snow) {
        for (let i = 0; i < 120; i++) {
          snowPositions[i * 3 + 1] -= delta * (0.12 + i % 5 * 0.018);
          if (snowPositions[i * 3 + 1] < -3.2) snowPositions[i * 3 + 1] = 3.2;
        }
        snow.geometry.attributes.position.needsUpdate = true;
      }
    }
    const targetY = target.y + turntableAngle;
    const targetDelta = shortestAngleDelta(world.rotation.y, targetY);
    const moving = Math.abs(world.rotation.x - target.x) + Math.abs(targetDelta) > 0.0001;
    if (!dirty && !moving && !active) return;
    const easing = motion.matches ? 1 : 1 - Math.exp(-delta * 16);
    world.rotation.x += (target.x - world.rotation.x) * easing;
    world.rotation.y += targetDelta * easing;
    snow.visible = environment === 'snow' && doc.settings.snow && presenting && !motion.matches;
    stars.visible = starsVisible(background, timeOfDay, presenting);
    renderer.render(scene, camera);
    dirty = false;
  });
  return {
    sync(project) {
      const changedSeed = project.seed !== terrainSeed;
      const changedEnvironment = project.settings.environment !== environment;
      const nextColors = JSON.stringify(project.settings.colors ?? {});
      const changedColors = nextColors !== colorsKey;
      const nextTurntable = JSON.stringify(project.settings.turntable);
      const changedTurntable = nextTurntable !== turntableKey;
      const previousStartAngle = JSON.parse(turntableKey).startAngle;
      doc = project;
      terrainSeed = project.seed;
      environment = project.settings.environment || 'snow';
      timeOfDay = project.settings.timeOfDay || 'day';
      background = parseBackground(project.settings.background ?? 'solid');
      colorsKey = nextColors;
      turntableKey = nextTurntable;
      if (changedTurntable && project.settings.turntable.startAngle !== previousStartAngle) {
        turntableAngle = startTurntableAngle(project.settings.turntable);
      }
      if (changedEnvironment || changedColors) applyEnvironment();
      if (changedSeed || changedEnvironment || changedColors) buildTerrain();
      applyTimeOfDay(timeOfDay, sceneParts);
      applyBackground(background, { scene, stars, solidSky: timeOfDaySky(timeOfDay) });
      renderer.setClearColor(0x000000, background === 'transparent' ? 0 : 1);
      applyLighting(light, resolveLighting(timeOfDay, project.settings.light));
      if (changedSeed) clouds.rotation.y = 0;
      syncClouds();
      syncObjects();
      syncSmoke();
      syncRain();
      select(selectedId);
    },
    setView(view) {
      target.x = view.x;
      target.y = view.y;
      target.zoom = clampZoom(view.zoom);
      camera.position.z = cameraDistance(camera.aspect, target.zoom);
      world.rotation.x = target.x;
      world.rotation.y = target.y + turntableAngle;
      dirty = true;
    },
    pick(clientX, clientY) {
      cast(clientX, clientY);
      const hit = raycaster.intersectObject(land, false)[0];
      return hit ? world.worldToLocal(hit.point).normalize().toArray() : null;
    },
    pickObject(clientX, clientY) {
      cast(clientX, clientY);
      const meshes = parts.filter((part) => part.mesh?.visible && part.mesh.count > 0);
      const hit = raycaster.intersectObjects([land, ...meshes.map((part) => part.mesh)], false)[0];
      if (!hit || hit.object === land) return null;
      const part = meshes.find((part) => part.mesh === hit.object);
      return instanceIds[part.key][hit.instanceId] ?? null;
    },
    select,
    brush,
    linePreview,
    freeze() {
      target.x = world.rotation.x;
      target.y = world.rotation.y - turntableAngle;
    },
    rotate(dx, dy) {
      target.y += dx;
      target.x = THREE.MathUtils.clamp(target.x + dy, -1.5, 1.5);
      dirty = true;
    },
    setZoom(zoom) {
      target.zoom = clampZoom(zoom);
      camera.position.z = cameraDistance(camera.aspect, target.zoom);
      dirty = true;
    },
    view() { return { x: target.x, y: target.y, zoom: target.zoom }; },
    async captureImage(options) {
      const { size, background: captureBackground } = imageOptions(options);
      if (disposed || !contextAvailable) throw localizedError('contextLost');
      land.geometry.computeBoundingSphere();
      const surfaceRadius = land.geometry.boundingSphere.center.length() + land.geometry.boundingSphere.radius;
      let radius = surfaceRadius;
      const sphere = new THREE.Sphere();
      const instance = new THREE.Matrix4();
      for (const part of parts) {
        if (!part.mesh?.visible) continue;
        part.geometry.computeBoundingSphere();
        for (let i = 0; i < part.mesh.count; i++) {
          part.mesh.getMatrixAt(i, instance);
          sphere.copy(part.geometry.boundingSphere).applyMatrix4(instance);
          radius = Math.max(radius, sphere.center.length() + sphere.radius);
        }
      }
      if (clouds.visible && clouds.count) {
        clouds.computeBoundingSphere();
        radius = Math.max(radius, clouds.boundingSphere.center.length() + clouds.boundingSphere.radius);
      }
      if (smoke.visible && smoke.count) radius = Math.max(radius, surfaceRadius + 0.72);
      const captureRainTime = rainTime;
      rainTime = 0;
      updateRainGeometry();
      if (rain.visible && rainData.length) {
        rainGeometry.computeBoundingSphere();
        radius = Math.max(radius, rainGeometry.boundingSphere.center.length() + rainGeometry.boundingSphere.radius);
      }
      const imageCamera = camera.clone();
      imageCamera.aspect = 1;
      imageCamera.position.set(0, 0, fitImageDistance(radius, imageCamera.fov));
      imageCamera.updateProjectionMatrix();
      const output = document.createElement('canvas');
      output.width = output.height = size;
      const context = output.getContext('2d');
      if (!context) throw new Error('Image canvas unavailable');
      const dimensions = renderer.getSize(new THREE.Vector2());
      const pixelRatio = renderer.getPixelRatio();
      const savedBackground = scene.background;
      const savedClearColor = renderer.getClearColor(new THREE.Color());
      const savedClearAlpha = renderer.getClearAlpha();
      const flags = [ring.visible, selection.visible, stars.visible, snow.visible, rain.visible, arrangement.visible, clouds.visible, smoke.visible];
      try {
        ring.visible = selection.visible = snow.visible = arrangement.visible = false;
        applyBackground(captureBackground, { scene, stars, solidSky: timeOfDaySky(timeOfDay) });
        stars.visible = starsVisible(captureBackground, timeOfDay, false);
        if (captureBackground === 'transparent') renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(1);
        renderer.setSize(size, size, false);
        renderer.render(scene, imageCamera);
        context.drawImage(canvas, 0, 0);
      } finally {
        scene.background = savedBackground;
        applyBackground(background, { scene, stars, solidSky: timeOfDaySky(timeOfDay) });
        renderer.setClearColor(savedClearColor, savedClearAlpha);
        [ring.visible, selection.visible, stars.visible, snow.visible, rain.visible, arrangement.visible, clouds.visible, smoke.visible] = flags;
        rainTime = captureRainTime;
        updateRainGeometry();
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(dimensions.x, dimensions.y, false);
        renderer.render(scene, camera);
      }
      // Copy first: encoding is asynchronous, but editor restoration must not be.
      return new Promise((resolve, reject) => {
        output.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG encoding failed'));
        }, 'image/png');
      });
    },
    preview(value) {
      presenting = value;
      if (value) turntableAngle = startTurntableAngle(doc.settings.turntable);
      ring.visible = false;
      arrangement.visible = !value;
      select(selectedId);
      dirty = true;
    },
    pause(value) {
      if (value) freezeTurntable();
      paused = value;
      dirty = true;
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      visibility.disconnect();
      motion.removeEventListener('change', motionChange);
      canvas.removeEventListener('webglcontextlost', contextLost);
      clearLinePreview();
      const geometries = new Set();
      const materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      parts.forEach((p) => { geometries.add(p.geometry); materials.add(p.mat); p.mesh?.dispose(); });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
