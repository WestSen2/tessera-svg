/** @typedef {{x: number, y: number}} Vec2 */

/** @param {number} [x] @param {number} [y] @returns {Vec2} */
export const vec = (x = 0, y = 0) => ({ x, y });

/** @param {Vec2} a @param {Vec2} b @returns {Vec2} */
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });

/** @param {Vec2} a @param {Vec2} b @returns {Vec2} */
export const subtract = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });

/** @param {Vec2} vector @param {number} scalar @returns {Vec2} */
export const scale = (vector, scalar) => ({ x: vector.x * scalar, y: vector.y * scalar });

/** @param {Vec2} a @param {Vec2} b @returns {number} */
export const dot = (a, b) => a.x * b.x + a.y * b.y;

/** @param {Vec2} a @param {Vec2} b @returns {number} */
export const cross = (a, b) => a.x * b.y - a.y * b.x;

/** @param {Vec2} vector @returns {number} */
export const lengthSquared = (vector) => dot(vector, vector);

/** @param {Vec2} vector @returns {number} */
export const magnitude = (vector) => Math.hypot(vector.x, vector.y);

/** @param {Vec2} a @param {Vec2} b @returns {number} */
export const distanceSquared = (a, b) => lengthSquared(subtract(a, b));

/** @param {Vec2} a @param {Vec2} b @returns {number} */
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * @param {Vec2} vector
 * @param {number} [length]
 * @returns {Vec2}
 */
export function normalize(vector, length = 1) {
  const current = magnitude(vector);
  return current <= Number.EPSILON ? { x: 0, y: 0 } : scale(vector, length / current);
}

/** @param {number} angle @param {number} [length] @returns {Vec2} */
export const fromAngle = (angle, length = 1) => ({
  x: Math.cos(angle) * length,
  y: Math.sin(angle) * length,
});

/**
 * Rotate counter-clockwise in mathematical coordinates (SVG y grows downward).
 * @param {Vec2} vector
 * @param {number} angle
 * @param {Vec2} [origin]
 * @returns {Vec2}
 */
export function rotate(vector, angle, origin = { x: 0, y: 0 }) {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const x = vector.x - origin.x;
  const y = vector.y - origin.y;
  return {
    x: origin.x + x * cosine - y * sine,
    y: origin.y + x * sine + y * cosine,
  };
}

/** @param {Vec2} a @param {Vec2} b @param {number} t @returns {Vec2} */
export const lerpVector = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/**
 * @param {Vec2} a
 * @param {Vec2} b
 * @param {number} [epsilon]
 * @returns {boolean}
 */
export const equals = (a, b, epsilon = 1e-9) => distance(a, b) <= epsilon;
