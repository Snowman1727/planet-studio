import { createProject, createStore } from './model.js';
import { localizedError, t } from './i18n.js';

export const GENERATOR_THEMES = Object.freeze(['forest', 'village', 'desert']);

const recipes = {
  forest: {
    environment: 'grass',
    view: { x: 0.16, y: -0.18, zoom: 1.04 },
    strokes: [
      ['mixed', 0.62, 0.66, [[-45, 18], [-125, -8], [55, 16], [142, -22], [5, 66]]],
      ['broadleaf', 0.5, 0.72, [[-90, 38], [-165, -32], [92, -30], [168, 30]]],
      ['flowers', 0.42, 0.82, [[-20, -18], [-140, 43], [75, 42], [140, 4]]],
      ['mushroom', 0.34, 0.76, [[-68, 5], [-155, -7], [31, 36], [116, -44]]],
      ['rock', 0.3, 0.62, [[-110, 35], [13, -24], [105, 10]]],
    ],
  },
  village: {
    environment: 'grass',
    view: { x: 0.12, y: -0.14, zoom: 1.08 },
    strokes: [
      ['house', 0.55, 0.72, [[-60, 8], [-145, -18], [15, 20], [72, -11], [145, 15]]],
      ['tree', 0.48, 0.7, [[-100, 29], [-172, -32], [42, 34], [112, -31], [168, 30]]],
      ['broadleaf', 0.4, 0.68, [[-30, -22], [-125, 3], [82, 5], [150, -2]]],
      ['flowers', 0.34, 0.8, [[-45, 17], [-118, -15], [28, -2], [102, 32]]],
      ['rock', 0.3, 0.55, [[-76, 42], [7, 50], [130, -18]]],
    ],
  },
  desert: {
    environment: 'desert',
    view: { x: 0.14, y: -0.22, zoom: 1.06 },
    strokes: [
      ['cactus', 0.58, 0.72, [[-65, 1], [-150, -13], [25, 18], [88, -8], [154, 22]]],
      ['rock', 0.52, 0.62, [[-102, 28], [-176, -35], [48, 35], [124, -33], [172, 13]]],
      ['house', 0.4, 0.64, [[-13, -6], [95, 16]]],
      ['broadleaf', 0.32, 0.6, [[-45, 22], [142, -10]]],
      ['flowers', 0.28, 0.7, [[-5, 17], [112, -22]]],
    ],
  },
};

function direction(longitude, latitude) {
  const lon = longitude * Math.PI / 180;
  const lat = latitude * Math.PI / 180;
  return [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)];
}

export function generatePlanet(theme, seed, locale = 'zh-CN') {
  if (typeof theme !== 'string' || !Object.hasOwn(recipes, theme)) throw localizedError('invalidGeneratorTheme');
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw localizedError('invalidGeneratorSeed');
  const recipe = recipes[theme];
  const project = createProject(seed);
  project.name = t(locale, `${theme}GeneratedName`);
  project.settings.environment = recipe.environment;
  project.settings.snow = false;
  project.settings.autoRotate = true;
  project.view = { ...recipe.view };
  const store = createStore(project);
  for (const [type, radius, density, points] of recipe.strokes) {
    store.begin(type, radius, density);
    for (const [longitude, latitude] of points) store.sample(direction(longitude, latitude));
    store.commit();
  }
  return store.project;
}
