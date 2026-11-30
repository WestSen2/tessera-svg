/** @typedef {{name: string, background: string, ink: string, colors: string[]}} Palette */

/** @type {Readonly<Record<string, Palette>>} */
export const palettes = Object.freeze({
  aurora: { name: 'aurora', background: '#071521', ink: '#d9fff5', colors: ['#5eead4', '#38bdf8', '#818cf8', '#c084fc', '#f0abfc'] },
  ember: { name: 'ember', background: '#1d1010', ink: '#fff1d6', colors: ['#ffcf70', '#ff9f68', '#f97066', '#d14d72', '#8e4a7b'] },
  tide: { name: 'tide', background: '#081a24', ink: '#e0f2fe', colors: ['#99f6e4', '#67e8f9', '#7dd3fc', '#60a5fa', '#a5b4fc'] },
  orchid: { name: 'orchid', background: '#100d21', ink: '#f5f3ff', colors: ['#f5d0fe', '#e879f9', '#c084fc', '#a78bfa', '#fda4af'] },
  solstice: { name: 'solstice', background: '#f4ecdf', ink: '#24343b', colors: ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#386641'] },
  graphite: { name: 'graphite', background: '#eeeeea', ink: '#171717', colors: ['#171717', '#404040', '#737373', '#a3a3a3', '#d4d4d4'] },
});

/** @param {string | Palette} [palette] @returns {Palette} */
export function resolvePalette(palette = 'aurora') {
  if (typeof palette === 'object' && Array.isArray(palette.colors) && palette.colors.length > 0) return palette;
  const resolved = palettes[String(palette).toLowerCase()];
  if (!resolved) throw new RangeError(`Unknown palette "${palette}". Available palettes: ${Object.keys(palettes).join(', ')}.`);
  return resolved;
}

/** @param {string} hex */
function rgb(hex) {
  const match = /^#([\da-f]{6})$/i.exec(hex);
  if (!match) throw new TypeError(`Expected a six-digit hex color, received "${hex}".`);
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Interpolate two six-digit hex colors. */
export function mixColors(/** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ amount) {
  const colorA = rgb(a);
  const colorB = rgb(b);
  const t = Math.min(1, Math.max(0, amount));
  return `#${colorA.map((value, index) => Math.round(value + (colorB[index] - value) * t).toString(16).padStart(2, '0')).join('')}`;
}
