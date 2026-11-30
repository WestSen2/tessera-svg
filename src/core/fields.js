/** @typedef {import('./vector.js').Vec2} Vec2 */
/** @typedef {{x: number, y: number, width: number, height: number}} Bounds */
/** @typedef {(point: Vec2) => Vec2} VectorField */
/** @typedef {(point: Vec2) => number} ScalarField */

import { containsPoint, smoothstep } from './geometry.js';
import { hashSeed } from './rng.js';
import { fromAngle, normalize } from './vector.js';

/** @param {number} x @param {number} y @param {number} seed */
function latticeValue(x, y, seed) {
  let hash = seed ^ Math.imul(x, 0x1f123bb5) ^ Math.imul(y, 0x5f356495);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967295;
}

/**
 * Smooth, seeded value-noise field with fractal Brownian motion.
 * @param {object} [options]
 * @param {string | number} [options.seed]
 * @param {number} [options.scale]
 * @param {number} [options.octaves]
 * @param {number} [options.lacunarity]
 * @param {number} [options.gain]
 * @returns {ScalarField} Values approximately in [-1, 1].
 */
export function createScalarField({ seed = 'tessera', scale = 180, octaves = 4, lacunarity = 2, gain = 0.5 } = {}) {
  if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('Field scale must be positive.');
  if (!Number.isInteger(octaves) || octaves < 1 || octaves > 8) throw new RangeError('Octaves must be an integer from 1 to 8.');
  const seedHash = hashSeed(seed);

  return (point) => {
    let amplitude = 1;
    let frequency = 1;
    let sum = 0;
    let normalization = 0;
    for (let octave = 0; octave < octaves; octave += 1) {
      const x = (point.x / scale) * frequency;
      const y = (point.y / scale) * frequency;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const tx = smoothstep(x - x0);
      const ty = smoothstep(y - y0);
      const top = latticeValue(x0, y0, seedHash + octave) * (1 - tx)
        + latticeValue(x0 + 1, y0, seedHash + octave) * tx;
      const bottom = latticeValue(x0, y0 + 1, seedHash + octave) * (1 - tx)
        + latticeValue(x0 + 1, y0 + 1, seedHash + octave) * tx;
      sum += (top * (1 - ty) + bottom * ty) * amplitude;
      normalization += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }
    return (sum / normalization) * 2 - 1;
  };
}

/**
 * Compose smooth noise, a broad wave and an optional central vortex.
 * @param {object} [options]
 * @param {string | number} [options.seed]
 * @param {number} [options.scale]
 * @param {Vec2} [options.origin]
 * @param {number} [options.swirl]
 * @returns {VectorField}
 */
export function createFlowField({ seed = 'tessera', scale = 240, origin = { x: 0, y: 0 }, swirl = 0.25 } = {}) {
  const noise = createScalarField({ seed, scale, octaves: 3 });
  return (point) => {
    const n = noise(point);
    const angle = n * Math.PI * 1.9 + Math.sin((point.x + point.y) / (scale * 1.7)) * 0.42;
    const base = fromAngle(angle);
    const dx = point.x - origin.x;
    const dy = point.y - origin.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const falloff = Math.exp(-distance / (scale * 3.2));
    return normalize({
      x: base.x - (dy / distance) * swirl * falloff,
      y: base.y + (dx / distance) * swirl * falloff,
    });
  };
}

/** One fourth-order Runge-Kutta integration step. */
export function rk4Step(/** @type {VectorField} */ field, /** @type {Vec2} */ point, /** @type {number} */ step) {
  if (!Number.isFinite(step) || step === 0) throw new RangeError('RK4 step must be finite and non-zero.');
  const k1 = field(point);
  const k2 = field({ x: point.x + (step / 2) * k1.x, y: point.y + (step / 2) * k1.y });
  const k3 = field({ x: point.x + (step / 2) * k2.x, y: point.y + (step / 2) * k2.y });
  const k4 = field({ x: point.x + step * k3.x, y: point.y + step * k3.y });
  return {
    x: point.x + (step / 6) * (k1.x + 2 * k2.x + 2 * k3.x + k4.x),
    y: point.y + (step / 6) * (k1.y + 2 * k2.y + 2 * k3.y + k4.y),
  };
}

/**
 * Trace a polyline through a vector field. Set bidirectional to trace both ways.
 * @param {object} options
 * @param {VectorField} options.field
 * @param {Vec2} options.start
 * @param {number} [options.step]
 * @param {number} [options.steps]
 * @param {Bounds | null} [options.bounds]
 * @param {number} [options.margin]
 * @param {boolean} [options.bidirectional]
 * @param {(point: Vec2, line: Vec2[]) => boolean} [options.accept]
 * @returns {Vec2[]}
 */
export function integrateStreamline({
  field,
  start,
  step = 4,
  steps = 100,
  bounds = null,
  margin = 0,
  bidirectional = false,
  accept = () => true,
}) {
  if (!Number.isInteger(steps) || steps < 1) throw new RangeError('Streamline steps must be a positive integer.');

  const trace = (direction) => {
    const line = [{ ...start }];
    for (let index = 0; index < steps; index += 1) {
      const next = rk4Step(field, line[line.length - 1], step * direction);
      if (![next.x, next.y].every(Number.isFinite)) break;
      if (bounds && !containsPoint(next, bounds, margin)) break;
      if (!accept(next, line)) break;
      line.push(next);
    }
    return line;
  };

  const forward = trace(1);
  if (!bidirectional) return forward;
  const backward = trace(-1).reverse();
  return [...backward.slice(0, -1), ...forward];
}
