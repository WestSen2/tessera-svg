import { constellation, constellationInfo } from './constellation.js';
import { contours, contoursInfo } from './contours.js';
import { flux, fluxInfo } from './flux.js';
import { mosaic, mosaicInfo } from './mosaic.js';

export { constellation, contours, flux, mosaic };
export const recipeInfo = Object.freeze({ flux: fluxInfo, contours: contoursInfo, mosaic: mosaicInfo, constellation: constellationInfo });
export const recipes = Object.freeze({ flux, contours, mosaic, constellation });

/**
 * Render a named recipe to a complete SVG string.
 * @param {string} name
 * @param {{width?: number, height?: number, seed?: string | number, palette?: string | import('../color/palettes.js').Palette, density?: number}} [options]
 * @returns {string}
 */
export function renderRecipe(name, options = {}) {
  const recipe = recipes[name];
  if (!recipe) throw new RangeError(`Unknown recipe "${name}". Available recipes: ${Object.keys(recipes).join(', ')}.`);
  return recipe(options);
}
