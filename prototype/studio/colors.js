import { Color } from 'three';
import { ENVIRONMENTS } from './catalog.js';
import { localizedError } from './i18n.js';

export function colorOverrides(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !['land', 'vegetation'].includes(key))) {
    throw localizedError('invalidColors');
  }
  const result = {};
  for (const [key, color] of Object.entries(value)) {
    if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) throw localizedError('invalidColors');
    result[key] = color.toLowerCase();
  }
  return result;
}

export function resolvePalette(settings) {
  const theme = { ...ENVIRONMENTS[settings.environment || 'snow'] };
  const colors = settings.colors ? colorOverrides(settings.colors) : {};
  if (colors.land) {
    const base = new Color(colors.land);
    theme.land = base.getHex();
    theme.shade = base.multiplyScalar(0.42).getHex();
  }
  if (colors.vegetation) {
    const base = new Color(colors.vegetation);
    theme.pine = theme.leaf = base.getHex();
    theme.tip = theme.leafTip = base.lerp(new Color(0xffffff), 0.18).getHex();
  }
  return theme;
}
