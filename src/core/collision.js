/** @typedef {import('./vector.js').Vec2} Vec2 */

import { distanceToSegment } from './geometry.js';

/** Spatial hash used to keep streamlines visually separated. */
export class StreamlineGrid {
  /** @param {number} [spacing] */
  constructor(spacing = 8) {
    if (!Number.isFinite(spacing) || spacing <= 0) throw new RangeError('Spacing must be positive.');
    this.spacing = spacing;
    /** @type {Map<string, Vec2[]>} */
    this.cells = new Map();
  }

  /** @param {Vec2} point */
  key(point) {
    return `${Math.floor(point.x / this.spacing)},${Math.floor(point.y / this.spacing)}`;
  }

  /** @param {Vec2} point @param {number} [clearance] */
  hasNearby(point, clearance = this.spacing) {
    const reach = Math.max(1, Math.ceil(clearance / this.spacing));
    const centerX = Math.floor(point.x / this.spacing);
    const centerY = Math.floor(point.y / this.spacing);
    const squared = clearance * clearance;
    for (let y = centerY - reach; y <= centerY + reach; y += 1) {
      for (let x = centerX - reach; x <= centerX + reach; x += 1) {
        const points = this.cells.get(`${x},${y}`);
        if (!points) continue;
        for (const other of points) {
          const dx = point.x - other.x;
          const dy = point.y - other.y;
          if (dx * dx + dy * dy < squared) return true;
        }
      }
    }
    return false;
  }

  /** @param {Vec2} point */
  addPoint(point) {
    const key = this.key(point);
    const cell = this.cells.get(key);
    if (cell) cell.push(point);
    else this.cells.set(key, [{ x: point.x, y: point.y }]);
  }

  /**
   * Store segments at sub-spacing intervals so nearby queries also cover long lines.
   * @param {Vec2[]} line
   */
  addLine(line) {
    if (line.length === 0) return;
    this.addPoint(line[0]);
    for (let index = 1; index < line.length; index += 1) {
      const start = line[index - 1];
      const end = line[index];
      const divisions = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / (this.spacing * 0.5)));
      for (let part = 1; part <= divisions; part += 1) {
        const t = part / divisions;
        this.addPoint({ x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t });
      }
    }
  }

  /**
   * Exact point-to-segment clearance against previously accepted lines.
   * @param {Vec2[]} line
   * @param {number} [clearance]
   */
  isClear(line, clearance = this.spacing) {
    for (let index = 0; index < line.length; index += 1) {
      if (this.hasNearby(line[index], clearance)) return false;
      if (index > 0) {
        const start = line[index - 1];
        const end = line[index];
        const divisions = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / (clearance * 0.5)));
        for (let part = 1; part < divisions; part += 1) {
          const t = part / divisions;
          if (this.hasNearby({ x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }, clearance)) return false;
        }
      }
    }
    return true;
  }
}

/**
 * Minimum distance from a point to a polyline.
 * @param {Vec2} point
 * @param {Vec2[]} line
 */
export function distanceToPolyline(point, line) {
  if (line.length === 0) return Number.POSITIVE_INFINITY;
  if (line.length === 1) return Math.hypot(point.x - line[0].x, point.y - line[0].y);
  let minimum = Number.POSITIVE_INFINITY;
  for (let index = 1; index < line.length; index += 1) {
    minimum = Math.min(minimum, distanceToSegment(point, line[index - 1], line[index]));
  }
  return minimum;
}
