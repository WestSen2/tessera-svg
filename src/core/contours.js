/** @typedef {import('./vector.js').Vec2} Vec2 */
/** @typedef {(point: Vec2) => number} ScalarField */

import { clamp } from './geometry.js';

/**
 * Extract line segments at scalar thresholds with marching squares.
 * Ambiguous saddles are resolved using the cell-center average.
 *
 * @param {object} options
 * @param {ScalarField} options.field
 * @param {number} options.width
 * @param {number} options.height
 * @param {number} [options.columns]
 * @param {number} [options.rows]
 * @param {number[]} options.levels
 * @returns {{value: number, segments: [Vec2, Vec2][]}[]}
 */
export function marchingSquares({ field, width, height, columns = 100, rows = 70, levels }) {
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 2 || rows < 2) {
    throw new RangeError('Contour grid requires at least two rows and columns.');
  }
  if (!Array.isArray(levels) || levels.length === 0) throw new RangeError('At least one contour level is required.');
  const dx = width / columns;
  const dy = height / rows;
  const values = Array.from({ length: rows + 1 }, (_, y) => (
    Array.from({ length: columns + 1 }, (_, x) => field({ x: x * dx, y: y * dy }))
  ));

  return levels.map((level) => {
    /** @type {[Vec2, Vec2][]} */
    const segments = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        const points = [
          { x: x * dx, y: y * dy },
          { x: (x + 1) * dx, y: y * dy },
          { x: (x + 1) * dx, y: (y + 1) * dy },
          { x: x * dx, y: (y + 1) * dy },
        ];
        const corners = [values[y][x], values[y][x + 1], values[y + 1][x + 1], values[y + 1][x]];
        /** @type {{edge: number, point: Vec2}[]} */
        const crossings = [];
        for (let edge = 0; edge < 4; edge += 1) {
          const next = (edge + 1) % 4;
          const a = corners[edge];
          const b = corners[next];
          if ((a < level && b >= level) || (a >= level && b < level)) {
            const t = clamp((level - a) / (b - a), 0, 1);
            crossings.push({
              edge,
              point: {
                x: points[edge].x + (points[next].x - points[edge].x) * t,
                y: points[edge].y + (points[next].y - points[edge].y) * t,
              },
            });
          }
        }
        if (crossings.length === 2) {
          segments.push([crossings[0].point, crossings[1].point]);
        } else if (crossings.length === 4) {
          const center = corners.reduce((sum, value) => sum + value, 0) / 4;
          const byEdge = new Map(crossings.map((crossing) => [crossing.edge, crossing.point]));
          if (center >= level) {
            segments.push([byEdge.get(0), byEdge.get(1)], [byEdge.get(2), byEdge.get(3)]);
          } else {
            segments.push([byEdge.get(0), byEdge.get(3)], [byEdge.get(1), byEdge.get(2)]);
          }
        }
      }
    }
    return { value: level, segments };
  });
}
