/** @typedef {import('./vector.js').Vec2} Vec2 */

import { createRng } from './rng.js';

/**
 * Bridson Poisson-disc sampling in a rectangle using an accelerating grid.
 *
 * @param {object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {number} options.radius Minimum distance between samples.
 * @param {string | number} [options.seed]
 * @param {number} [options.k] Candidate attempts per active point.
 * @param {number} [options.margin]
 * @param {number} [options.maxPoints]
 * @returns {Vec2[]}
 */
export function poissonDisc({
  width,
  height,
  radius,
  seed = 'tessera',
  k = 30,
  margin = 0,
  maxPoints = Number.POSITIVE_INFINITY,
}) {
  if (![width, height, radius, margin].every(Number.isFinite) || width <= 0 || height <= 0 || radius <= 0 || margin < 0) {
    throw new RangeError('Sampling requires positive width, height, radius and a non-negative margin.');
  }
  if (!Number.isInteger(k) || k < 1) throw new RangeError('k must be a positive integer.');
  if (!(maxPoints > 0)) throw new RangeError('maxPoints must be positive.');
  if (width <= margin * 2 || height <= margin * 2) {
    throw new RangeError('Margin leaves no usable sampling area.');
  }

  const rng = createRng(seed);
  const cellSize = radius / Math.SQRT2;
  const columns = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const grid = new Array(columns * rows).fill(-1);
  /** @type {Vec2[]} */
  const points = [];
  /** @type {number[]} */
  const active = [];
  const minX = margin;
  const minY = margin;
  const maxX = width - margin;
  const maxY = height - margin;

  const gridIndex = (point) => (
    Math.min(rows - 1, Math.floor(point.y / cellSize)) * columns
    + Math.min(columns - 1, Math.floor(point.x / cellSize))
  );

  const fits = (point) => {
    if (point.x < minX || point.x > maxX || point.y < minY || point.y > maxY) return false;
    const gridX = Math.min(columns - 1, Math.floor(point.x / cellSize));
    const gridY = Math.min(rows - 1, Math.floor(point.y / cellSize));
    for (let y = Math.max(0, gridY - 2); y <= Math.min(rows - 1, gridY + 2); y += 1) {
      for (let x = Math.max(0, gridX - 2); x <= Math.min(columns - 1, gridX + 2); x += 1) {
        const index = grid[y * columns + x];
        if (index !== -1) {
          const other = points[index];
          const dx = point.x - other.x;
          const dy = point.y - other.y;
          if (dx * dx + dy * dy < radius * radius - 1e-8) return false;
        }
      }
    }
    return true;
  };

  const insert = (point) => {
    const index = points.length;
    points.push(point);
    active.push(index);
    grid[gridIndex(point)] = index;
  };

  insert({ x: rng.range(minX, maxX), y: rng.range(minY, maxY) });

  while (active.length > 0 && points.length < maxPoints) {
    const activePosition = rng.integer(0, active.length);
    const origin = points[active[activePosition]];
    let accepted = false;

    for (let attempt = 0; attempt < k && points.length < maxPoints; attempt += 1) {
      const angle = rng.range(0, Math.PI * 2);
      const distance = radius * (1 + rng.next());
      const candidate = {
        x: origin.x + Math.cos(angle) * distance,
        y: origin.y + Math.sin(angle) * distance,
      };
      if (fits(candidate)) {
        insert(candidate);
        accepted = true;
        break;
      }
    }

    if (!accepted) active.splice(activePosition, 1);
  }

  return points;
}
