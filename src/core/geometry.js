/** @typedef {import('./vector.js').Vec2} Vec2 */
/** @typedef {{x: number, y: number, width: number, height: number}} Bounds */

/** @param {number} value @param {number} min @param {number} max */
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** @param {number} a @param {number} b @param {number} t */
export const lerp = (a, b, t) => a + (b - a) * t;

/** @param {number} value */
export const smoothstep = (value) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * @param {number} value
 * @param {number} inMin
 * @param {number} inMax
 * @param {number} outMin
 * @param {number} outMax
 */
export function mapRange(value, inMin, inMax, outMin, outMax) {
  if (inMax === inMin) throw new RangeError('Input range cannot have zero length.');
  return lerp(outMin, outMax, (value - inMin) / (inMax - inMin));
}

/** @param {Vec2} point @param {Bounds} bounds @param {number} [margin] */
export const containsPoint = (point, bounds, margin = 0) => (
  point.x >= bounds.x + margin
  && point.x <= bounds.x + bounds.width - margin
  && point.y >= bounds.y + margin
  && point.y <= bounds.y + bounds.height - margin
);

/** @param {Vec2} point @param {Vec2} start @param {Vec2} end */
export function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const denominator = dx * dx + dy * dy;
  if (denominator === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const t = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / denominator, 0, 1);
  return Math.hypot(point.x - (start.x + dx * t), point.y - (start.y + dy * t));
}

/** Ray-casting point-in-polygon test. @param {Vec2} point @param {Vec2[]} polygon */
export function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index];
    const b = polygon[previous];
    const crosses = (a.y > point.y) !== (b.y > point.y)
      && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** @param {Vec2[]} polygon */
export function signedPolygonArea(polygon) {
  let sum = 0;
  for (let index = 0; index < polygon.length; index += 1) {
    const next = (index + 1) % polygon.length;
    sum += polygon[index].x * polygon[next].y - polygon[next].x * polygon[index].y;
  }
  return sum / 2;
}

/** @param {Vec2[]} polygon */
export function polygonCentroid(polygon) {
  const area = signedPolygonArea(polygon);
  if (Math.abs(area) < 1e-10) {
    const sum = polygon.reduce((total, point) => ({ x: total.x + point.x, y: total.y + point.y }), { x: 0, y: 0 });
    return { x: sum.x / polygon.length, y: sum.y / polygon.length };
  }
  let x = 0;
  let y = 0;
  for (let index = 0; index < polygon.length; index += 1) {
    const next = (index + 1) % polygon.length;
    const factor = polygon[index].x * polygon[next].y - polygon[next].x * polygon[index].y;
    x += (polygon[index].x + polygon[next].x) * factor;
    y += (polygon[index].y + polygon[next].y) * factor;
  }
  return { x: x / (6 * area), y: y / (6 * area) };
}

/** @param {Vec2[]} polygon @param {Vec2} center @param {number} factor */
export const scalePolygon = (polygon, center, factor) => polygon.map((point) => ({
  x: center.x + (point.x - center.x) * factor,
  y: center.y + (point.y - center.y) * factor,
}));

/** @param {Bounds} bounds @returns {Vec2[]} */
export const rectanglePolygon = (bounds) => [
  { x: bounds.x, y: bounds.y },
  { x: bounds.x + bounds.width, y: bounds.y },
  { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
  { x: bounds.x, y: bounds.y + bounds.height },
];

/**
 * Clip a convex polygon to dot(point, normal) <= offset.
 * @param {Vec2[]} polygon
 * @param {Vec2} normal
 * @param {number} offset
 * @returns {Vec2[]}
 */
export function clipPolygonHalfPlane(polygon, normal, offset) {
  if (polygon.length === 0) return [];
  const output = [];
  const evaluate = (point) => point.x * normal.x + point.y * normal.y - offset;
  let previous = polygon[polygon.length - 1];
  let previousValue = evaluate(previous);
  for (const current of polygon) {
    const currentValue = evaluate(current);
    const currentInside = currentValue <= 1e-9;
    const previousInside = previousValue <= 1e-9;
    if (currentInside !== previousInside) {
      const t = previousValue / (previousValue - currentValue);
      output.push({
        x: previous.x + (current.x - previous.x) * t,
        y: previous.y + (current.y - previous.y) * t,
      });
    }
    if (currentInside) output.push(current);
    previous = current;
    previousValue = currentValue;
  }
  return output;
}
