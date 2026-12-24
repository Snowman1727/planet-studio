import { localizedError } from './i18n.js';
import { MIN_ZOOM, MAX_ZOOM } from './view.js';
import { mixShares } from './mixed-brush.js';
import { lineCandidates } from './line-brush.js';
import { ringCandidates } from './ring-brush.js';
import { colorOverrides } from './colors.js';
import { isTimeOfDay, parseLighting } from './time-of-day.js';
import { cloudDefaults, parseClouds, resolveClouds } from './clouds.js';
import { parseSmoke, resolveSmoke, smokeDefaults } from './smoke.js';
import { parseRain, rainDefaults, resolveRain } from './rain.js';
import { parseBackground } from './background.js';
import { resolveTurntable } from './turntable.js';

export const MAX_OBJECTS = 2000;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const HISTORY_LIMIT = 40;
export const BOOKMARK_LIMIT = 8;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
const clone = (value) => structuredClone(value);
const fail = () => { throw localizedError('invalidProject'); };
const bounded = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const validBookmarkView = (view) => view && bounded(view.x, -1.5, 1.5) &&
  bounded(view.y, -100000, 100000) && bounded(view.zoom, MIN_ZOOM, MAX_ZOOM);

export function createProject(seed = 1727) {
  return {
    version: 2, generator: 1, name: '未命名星球', seed: seed >>> 0,
    settings: {
      environment: 'snow', timeOfDay: 'day', background: 'solid', snow: true, autoRotate: true,
      clouds: cloudDefaults(), smoke: smokeDefaults(), rain: rainDefaults(), turntable: resolveTurntable(undefined),
    },
    view: { x: 0.12, y: -0.2, zoom: 1 },
    bookmarks: [],
    objects: [],
  };
}

export function parseProject(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_FILE_BYTES) {
    throw localizedError('fileTooLarge');
  }
  let doc;
  try { doc = JSON.parse(text); } catch { fail(); }
  if (!doc || ![1, 2].includes(doc.version) || doc.generator !== 1 ||
      typeof doc.name !== 'string' || doc.name.length > 80 ||
      !Number.isInteger(doc.seed) || !bounded(doc.seed, 0, 4294967295) ||
      !Array.isArray(doc.objects) || doc.objects.length > MAX_OBJECTS ||
      typeof doc.settings?.snow !== 'boolean' || typeof doc.settings?.autoRotate !== 'boolean' ||
      !bounded(doc.view?.x, -1.5, 1.5) || !bounded(doc.view?.y, -100000, 100000)) fail();
  const environment = doc.version === 1 ? 'snow' : doc.settings.environment;
  if (typeof environment !== 'string' || !Object.hasOwn(ENVIRONMENTS, environment)) fail();
  const timeOfDay = doc.version === 1 || !Object.hasOwn(doc.settings, 'timeOfDay')
    ? 'day'
    : doc.settings.timeOfDay;
  if (!isTimeOfDay(timeOfDay)) fail();
  const background = !Object.hasOwn(doc.settings, 'background') ? 'solid' : doc.settings.background;
  try { parseBackground(background); } catch { fail(); }
  let clouds;
  try { clouds = resolveClouds(doc.settings.clouds); } catch { fail(); }
  let smoke;
  try { smoke = resolveSmoke(doc.settings.smoke); } catch { fail(); }
  let rain;
  try { rain = resolveRain(doc.settings.rain); } catch { fail(); }
  let turntable;
  try { turntable = resolveTurntable(doc.settings.turntable); } catch { fail(); }
  if (doc.settings.snow && rain.enabled) fail();
  let light;
  if (Object.hasOwn(doc.settings, 'light')) {
    try { light = parseLighting(doc.settings.light); } catch { fail(); }
  }
  let colors = {};
  if (Object.hasOwn(doc.settings, 'colors')) {
    try { colors = colorOverrides(doc.settings.colors); } catch { fail(); }
  }
  const zoom = Object.hasOwn(doc.view, 'zoom') ? doc.view.zoom : 1;
  if (!bounded(zoom, MIN_ZOOM, MAX_ZOOM)) fail();
  const rawBookmarks = Object.hasOwn(doc, 'bookmarks') ? doc.bookmarks : [];
  if (!Array.isArray(rawBookmarks) || rawBookmarks.length > BOOKMARK_LIMIT) fail();
  const bookmarkNames = new Set();
  const bookmarks = rawBookmarks.map((bookmark) => {
    if (!bookmark || typeof bookmark.name !== 'string' ||
        !bookmark.name.length || bookmark.name.length > 40 ||
        bookmark.name.trim() !== bookmark.name || !validBookmarkView(bookmark.view)) fail();
    const key = bookmark.name.toLowerCase();
    if (bookmarkNames.has(key)) fail();
    bookmarkNames.add(key);
    return { name: bookmark.name, view: { x: bookmark.view.x, y: bookmark.view.y, zoom: bookmark.view.zoom } };
  });
  const ids = new Set();
  const objects = doc.objects.map((object) => {
    if (!object || typeof object.id !== 'string' || !/^[\w:-]{1,64}$/.test(object.id) ||
        ids.has(object.id) || typeof object.type !== 'string' || !Object.hasOwn(BRUSHES, object.type) ||
        (doc.version === 1 && !['tree', 'house'].includes(object.type)) ||
        !Array.isArray(object.direction) || object.direction.length !== 3 ||
        !object.direction.every((n) => bounded(n, -1, 1)) ||
        Math.abs(Math.hypot(...object.direction) - 1) > 0.0001 ||
        !bounded(object.scale, 0.75, 1.2) || !bounded(object.heading, 0, Math.PI * 2) ||
        (Object.hasOwn(object, 'locked') && typeof object.locked !== 'boolean') ||
        (Object.hasOwn(object, 'variant') && (doc.version === 1 || object.type !== 'house' || ![0, 1, 2].includes(object.variant)))) fail();
    ids.add(object.id);
    return {
      id: object.id, type: object.type, direction: [...object.direction], scale: object.scale, heading: object.heading,
      ...(object.locked ? { locked: true } : {}),
      ...(Object.hasOwn(object, 'variant') ? { variant: object.variant } : {}),
    };
  });
  return {
    version: 2, generator: 1, name: doc.name, seed: doc.seed,
    settings: { environment, timeOfDay, background, snow: doc.settings.snow, autoRotate: doc.settings.autoRotate, clouds, smoke, rain, turntable,
      ...(light ? { light } : {}), ...(Object.keys(colors).length ? { colors } : {}) },
    view: { x: doc.view.x, y: doc.view.y, zoom }, bookmarks, objects,
  };
}

function hash(value) {
  let n = value >>> 0;
  n = Math.imul(n ^ n >>> 16, 0x21f0aaad);
  n = Math.imul(n ^ n >>> 15, 0x735a2d97);
  return ((n ^ n >>> 15) >>> 0) / 4294967296;
}

// Conservative angular bounds cover canopies/roof corners on the lowest land.
const footprint = (object) => BRUSHES[object.type].footprint * object.scale;
const maxFootprint = Math.max(...Object.values(BRUSHES).map((brush) => brush.footprint)) * 1.2;
function candidates(seed, type, mix = null) {
  const count = mix ? 16000 : BRUSHES[type].candidates;
  const phase = hash(seed + 73) * Math.PI * 2;
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - 2 * (i + 0.5) / count;
    const r = Math.sqrt(1 - y * y);
    const phi = i * Math.PI * (3 - Math.sqrt(5)) + phase;
    const base = (seed ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0;
    const choice = mix ? hash(base + 53) : 0;
    const selected = mix ? (choice < mix.tree ? 'tree' : choice < mix.tree + mix.flowers ? 'flowers' : 'rock') : type;
    return {
      id: `${mix ? 'eco' : type}:${i}`, type: selected, direction: [r * Math.cos(phi), y, r * Math.sin(phi)],
      scale: 0.75 + hash(base + 17) * 0.45,
      heading: hash(base + 29) * Math.PI * 2,
      chance: hash(base + 41),
      ...(selected === 'house' ? { variant: Math.floor(hash(base + 91) * 3) } : {}),
    };
  }).sort((a, b) => a.chance - b.chance);
}

// Cartesian buckets avoid longitude seams and singularities at the poles.
class SpatialIndex {
  cells = new Map();
  key(x, y, z) { return `${x},${y},${z}`; }
  coords(direction) { return direction.map((n) => Math.floor(n / 0.16)); }
  add(object) {
    const key = this.key(...this.coords(object.direction));
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push(object);
  }
  fits(object, ignoreId = null) {
    const [x, y, z] = this.coords(object.direction);
    const radius = footprint(object);
    const reach = Math.ceil((radius + maxFootprint) / 0.16);
    for (let a = x - reach; a <= x + reach; a++) {
      for (let b = y - reach; b <= y + reach; b++) {
        for (let c = z - reach; c <= z + reach; c++) {
          for (const other of this.cells.get(this.key(a, b, c)) ?? []) {
            if (other.id === ignoreId) continue;
            if (dot(object.direction, other.direction) > Math.cos(radius + footprint(other))) return false;
          }
        }
      }
    }
    return true;
  }
}

function unit(direction) {
  if (!Array.isArray(direction) || direction.length !== 3 || !direction.every(Number.isFinite)) return null;
  const length = Math.hypot(...direction);
  return Number.isFinite(length) && length > 0.00001 ? direction.map((n) => n / length) : null;
}
function interpolate(a, b, t) {
  const arc = angle(a, b);
  if (arc < 1e-8) return [...b];
  const denominator = Math.sin(arc);
  return unit(a.map((n, i) => n * Math.sin((1 - t) * arc) / denominator + b[i] * Math.sin(t * arc) / denominator));
}

export function createStore(initial) {
  let project = parseProject(JSON.stringify(initial));
  let index;
  let ids;
  let population;
  let stroke = null;
  const past = [];
  const future = [];
  function rebuild() {
    index = new SpatialIndex();
    project.objects.forEach((object) => index.add(object));
    ids = new Set(project.objects.map((object) => object.id));
  }
  function resetCandidates() {
    population = Object.fromEntries(Object.keys(BRUSHES).map((type) => [type, candidates(project.seed, type)]));
    rebuild();
  }
  resetCandidates();

  function stamp(center) {
    if (stroke.type === 'erase') {
      const cos = Math.cos(stroke.radius);
      project.objects = project.objects.filter((object) =>
        object.locked || (stroke.eraseType !== 'all' && object.type !== stroke.eraseType) || dot(center, object.direction) < cos);
      rebuild();
      return;
    }
    if (project.objects.length >= MAX_OBJECTS) return;
    for (const candidate of population[stroke.type]) {
      if (candidate.chance > stroke.density) break;
      const margin = stroke.radius - footprint(candidate);
      if (margin <= 0 || ids.has(candidate.id) || dot(center, candidate.direction) < Math.cos(margin)) continue;
      if (!index.fits(candidate)) continue;
      const { chance: unused, ...object } = candidate;
      project.objects.push(object);
      ids.add(object.id);
      index.add(object);
      if (project.objects.length >= MAX_OBJECTS) break;
    }
  }
  function cancel() {
    if (!stroke) return false;
    project = stroke.before;
    stroke = null;
    rebuild();
    return true;
  }
  function finishSegment() {
    if (stroke?.type !== 'edit' && stroke?.last) stamp(stroke.last);
  }
  function beginObjectEdit(id, allowLocked = false) {
    const object = (stroke?.before ?? project).objects.find((object) => object.id === id);
    if (!object || (object.locked && !allowLocked)) return false;
    cancel();
    stroke = { type: 'edit', id, before: clone(project) };
    return true;
  }
  function beginEdit(id) { return beginObjectEdit(id); }
  function commit() {
    if (!stroke) return false;
    finishSegment();
    const before = stroke.before;
    stroke = null;
    if (JSON.stringify(before.objects) === JSON.stringify(project.objects)) return false;
    past.push(before);
    if (past.length > HISTORY_LIMIT) past.shift();
    future.length = 0;
    return true;
  }
  function filterArrangement(generated) {
    const occupancy = new SpatialIndex();
    project.objects.forEach((object) => occupancy.add(object));
    const { objects: candidates, ...geometry } = generated;
    const result = { ...geometry, objects: [], requested: candidates.length, blocked: 0, limited: 0 };
    for (const object of generated.objects) {
      if (ids.has(object.id) || !occupancy.fits(object)) { result.blocked++; continue; }
      if (project.objects.length + result.objects.length >= MAX_OBJECTS) { result.limited++; continue; }
      result.objects.push(object);
      occupancy.add(object);
    }
    return result;
  }
  function previewLine(options) {
    if (stroke) throw localizedError('lineBusy');
    return filterArrangement(lineCandidates({ ...options, seed: project.seed }));
  }
  function previewRing(options) {
    if (stroke) throw localizedError('lineBusy');
    return filterArrangement(ringCandidates({ ...options, seed: project.seed }));
  }
  function commitArrangement(result) {
    if (!result.objects.length) return false;
    stroke = { type: 'arrangement', before: clone(project) };
    project.objects.push(...result.objects);
    rebuild();
    return commit();
  }
  return {
    get project() { return project; },
    get active() { return Boolean(stroke); },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    setColor(role, value) {
      const next = colorOverrides({ [role]: value });
      cancel();
      if (project.settings.colors?.[role] === next[role]) return false;
      project.settings.colors = { ...project.settings.colors, ...next };
      return true;
    },
    resetColors() {
      cancel();
      if (!project.settings.colors) return false;
      delete project.settings.colors;
      return true;
    },
    setLighting(value) {
      let light;
      try { light = parseLighting(value); } catch { throw localizedError('invalidProject'); }
      cancel();
      const current = project.settings.light;
      if (current?.azimuth === light.azimuth && current?.elevation === light.elevation &&
          current?.intensity === light.intensity) return false;
      project.settings.light = light;
      return true;
    },
    setBackground(value) {
      let background;
      try { background = parseBackground(value); } catch { throw localizedError('invalidProject'); }
      cancel();
      if (project.settings.background === background) return false;
      project.settings.background = background;
      return true;
    },
    resetLighting() {
      cancel();
      if (!project.settings.light) return false;
      delete project.settings.light;
      return true;
    },
    setClouds(value) {
      let clouds;
      try { clouds = parseClouds(value); } catch { throw localizedError('invalidProject'); }
      cancel();
      if (project.settings.clouds.enabled === clouds.enabled &&
          project.settings.clouds.count === clouds.count) return false;
      project.settings.clouds = clouds;
      return true;
    },
    setSnow(value) {
      if (typeof value !== 'boolean') throw localizedError('invalidProject');
      cancel();
      const rainChanged = value && project.settings.rain.enabled;
      if (project.settings.snow === value && !rainChanged) return false;
      project.settings.snow = value;
      if (rainChanged) project.settings.rain = { ...project.settings.rain, enabled: false };
      return true;
    },
    setRain(value) {
      let rain;
      try { rain = parseRain(value); } catch { throw localizedError('invalidProject'); }
      cancel();
      const snowChanged = rain.enabled && project.settings.snow;
      const current = project.settings.rain;
      if (current.enabled === rain.enabled && current.intensity === rain.intensity && !snowChanged) return false;
      project.settings.rain = rain;
      if (snowChanged) project.settings.snow = false;
      return true;
    },
    setSmoke(value) {
      let smoke;
      try { smoke = parseSmoke(value); } catch { throw localizedError('invalidProject'); }
      cancel();
      if (project.settings.smoke.enabled === smoke.enabled) return false;
      project.settings.smoke = smoke;
      return true;
    },
    setTurntable(value) {
      let turntable;
      try { turntable = resolveTurntable(value); } catch { throw localizedError('invalidProject'); }
      cancel();
      const current = project.settings.turntable;
      if (current.direction === turntable.direction &&
          current.speed === turntable.speed &&
          current.startAngle === turntable.startAngle) return false;
      project.settings.turntable = turntable;
      return true;
    },
    previewLine,
    commitLine(options) { return commitArrangement(previewLine(options)); },
    previewRing,
    commitRing(options) { return commitArrangement(previewRing(options)); },
    beginEdit,
    setObjectLocked(id, locked) {
      if (typeof locked !== 'boolean') throw localizedError('invalidObjectLock');
      const object = (stroke?.before ?? project).objects.find((object) => object.id === id);
      if (!object || Boolean(object.locked) === locked) return false;
      beginObjectEdit(id, true);
      const target = project.objects.find((object) => object.id === id);
      if (locked) target.locked = true;
      else delete target.locked;
      return commit();
    },
    edit(patch) {
      if (!stroke || stroke.type !== 'edit') return false;
      if (!patch || Array.isArray(patch) || typeof patch !== 'object' ||
          Object.keys(patch).some((key) => !['direction', 'scale', 'heading'].includes(key)) ||
          (Object.hasOwn(patch, 'scale') && !bounded(patch.scale, 0.75, 1.2)) ||
          (Object.hasOwn(patch, 'heading') && !bounded(patch.heading, 0, Math.PI * 2)) ||
          (Object.hasOwn(patch, 'direction') && !unit(patch.direction))) throw localizedError('invalidObjectEdit');
      const position = project.objects.findIndex((object) => object.id === stroke.id);
      const previous = project.objects[position];
      if (!previous || previous.locked) return false;
      const next = { ...previous, ...patch };
      if (Object.hasOwn(patch, 'direction')) next.direction = unit(patch.direction);
      const moved = next.direction.some((n, i) => n !== previous.direction[i]);
      if ((moved || next.scale > previous.scale) && !index.fits(next, previous.id)) return false;
      project.objects[position] = next;
      rebuild();
      return true;
    },
    deleteObject(id) {
      if (!beginEdit(id)) return false;
      project.objects = project.objects.filter((object) => object.id !== id);
      rebuild();
      return commit();
    },
    addBookmark(name, view) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 40 || !validBookmarkView(view)) {
        throw localizedError('invalidBookmark');
      }
      const trimmed = name.trim();
      if (project.bookmarks.some((bookmark) => bookmark.name.toLowerCase() === trimmed.toLowerCase())) {
        throw localizedError('bookmarkDuplicate');
      }
      if (project.bookmarks.length >= BOOKMARK_LIMIT) throw localizedError('bookmarkLimit');
      cancel();
      project.bookmarks.push({ name: trimmed, view: { x: view.x, y: view.y, zoom: view.zoom } });
      return true;
    },
    removeBookmark(index) {
      if (!Number.isInteger(index) || index < 0 || index >= project.bookmarks.length) return false;
      cancel();
      project.bookmarks.splice(index, 1);
      return true;
    },
    begin(type, radius, density, eraseType = 'all', mix) {
      if ((type !== 'erase' && type !== 'mixed' && !Object.hasOwn(BRUSHES, type)) || !bounded(radius, 0.04, 0.7) || !bounded(density, 0, 1) ||
          (type === 'erase' && (typeof eraseType !== 'string' || (eraseType !== 'all' && !Object.hasOwn(BRUSHES, eraseType))))) {
        throw localizedError('invalidBrush');
      }
      const shares = type === 'mixed' ? mixShares(mix) : null;
      cancel();
      if (shares) population.mixed = candidates(project.seed, 'mixed', shares);
      stroke = { type, radius, density, eraseType, before: clone(project), last: null, needed: radius / 4 };
    },
    sample(direction) {
      if (!stroke || stroke.type === 'edit') return;
      const next = unit(direction);
      if (!next) {
        finishSegment();
        stroke.last = null;
        stroke.needed = stroke.radius / 4;
        return;
      }
      if (!stroke.last) {
        stamp(next);
        stroke.last = next;
        return;
      }
      let from = stroke.last;
      let remaining = angle(from, next);
      // Missed/backside hits are separate segments, not enormous brush bridges.
      if (remaining > Math.PI / 2) {
        finishSegment();
        stamp(next);
        stroke.last = next;
        stroke.needed = stroke.radius / 4;
        return;
      }
      let steps = 0;
      while (remaining + 1e-10 >= stroke.needed && steps++ < 160) {
        const point = interpolate(from, next, Math.min(1, stroke.needed / remaining));
        stamp(point);
        remaining = Math.max(0, remaining - stroke.needed);
        from = point;
        stroke.needed = stroke.radius / 4;
      }
      stroke.needed = Math.max(1e-8, stroke.needed - remaining);
      stroke.last = next;
    },
    commit,
    cancel,
    undo() {
      cancel();
      if (!past.length) return false;
      future.push(clone(project));
      project = { ...project, objects: past.pop().objects };
      rebuild();
      return true;
    },
    redo() {
      cancel();
      if (!future.length) return false;
      past.push(clone(project));
      project = { ...project, objects: future.pop().objects };
      rebuild();
      return true;
    },
    replace(next) {
      const validated = parseProject(JSON.stringify(next));
      cancel();
      project = validated;
      past.length = future.length = 0;
      resetCandidates();
    },
  };
}
import { BRUSHES, ENVIRONMENTS } from './catalog.js';
