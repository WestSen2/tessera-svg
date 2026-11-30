import { resolvePalette } from '../color/palettes.js';

/** Validate and normalize options shared by every recipe. */
export function normalizeRecipeOptions(/** @type {object} */ options, /** @type {string} */ defaultPalette) {
  const width = options.width ?? 1200;
  const height = options.height ?? 800;
  const density = options.density ?? 1;
  const seed = options.seed ?? 'tessera';
  if (!Number.isFinite(width) || !Number.isInteger(width) || width < 32 || width > 8192) {
    throw new RangeError('Width must be an integer from 32 to 8192.');
  }
  if (!Number.isFinite(height) || !Number.isInteger(height) || height < 32 || height > 8192) {
    throw new RangeError('Height must be an integer from 32 to 8192.');
  }
  if (!Number.isFinite(density) || density < 0.25 || density > 3) {
    throw new RangeError('Density must be between 0.25 and 3.');
  }
  if (typeof seed !== 'string' && !(typeof seed === 'number' && Number.isFinite(seed))) {
    throw new TypeError('Seed must be a string or finite number.');
  }
  return { width, height, density, seed, palette: resolvePalette(options.palette ?? defaultPalette) };
}
