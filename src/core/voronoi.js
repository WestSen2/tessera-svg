/** @typedef {import('./vector.js').Vec2} Vec2 */
/** @typedef {{x: number, y: number, width: number, height: number}} Bounds */

import { clipPolygonHalfPlane, rectanglePolygon } from './geometry.js';

/**
 * Compute bounded Voronoi cells by clipping each site with neighbor bisectors.
 * Best for the modest point counts used in artwork, not large GIS datasets.
 *
 * @param {Vec2[]} points
 * @param {Bounds} bounds
 * @returns {{site: Vec2, polygon: Vec2[]}[]}
 */
export function voronoiCells(points, bounds) {
  return points.map((site, index) => {
    let polygon = rectanglePolygon(bounds);
    for (let otherIndex = 0; otherIndex < points.length && polygon.length > 0; otherIndex += 1) {
      if (otherIndex === index) continue;
      const other = points[otherIndex];
      const normal = { x: other.x - site.x, y: other.y - site.y };
      const offset = (other.x * other.x + other.y * other.y - site.x * site.x - site.y * site.y) / 2;
      polygon = clipPolygonHalfPlane(polygon, normal, offset);
    }
    return { site, polygon };
  }).filter((cell) => cell.polygon.length >= 3);
}
