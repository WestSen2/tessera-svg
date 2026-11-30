/**
 * Stable 32-bit hash for string and numeric seeds.
 * @param {string | number} seed
 * @returns {number}
 */
export function hashSeed(seed) {
  if (typeof seed !== 'string' && !(typeof seed === 'number' && Number.isFinite(seed))) {
    throw new TypeError('Seed must be a finite number or a string.');
  }
  const text = String(seed);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash += hash << 13;
  hash ^= hash >>> 7;
  hash += hash << 3;
  hash ^= hash >>> 17;
  hash += hash << 5;
  return hash >>> 0;
}

/** Mulberry32-based deterministic pseudo-random number generator. */
export class Rng {
  /** @param {string | number} seed */
  constructor(seed = 'tessera') {
    this.seed = seed;
    this.state = hashSeed(seed);
  }

  /** @returns {number} A number in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let value = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * @param {number} min
   * @param {number} max
   * @returns {number} A number in [min, max).
   */
  range(min, max) {
    if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) {
      throw new RangeError('Range requires finite values with max >= min.');
    }
    return min + (max - min) * this.next();
  }

  /**
   * @param {number} min Inclusive lower bound.
   * @param {number} maxExclusive Exclusive upper bound.
   * @returns {number}
   */
  integer(min, maxExclusive) {
    if (!Number.isInteger(min) || !Number.isInteger(maxExclusive) || maxExclusive <= min) {
      throw new RangeError('Integer range requires integer values with maxExclusive > min.');
    }
    return min + Math.floor(this.next() * (maxExclusive - min));
  }

  /** @param {number} [probability] @returns {boolean} */
  chance(probability = 0.5) {
    if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
      throw new RangeError('Probability must be between 0 and 1.');
    }
    return this.next() < probability;
  }

  /**
   * @template T
   * @param {readonly T[]} items
   * @returns {T}
   */
  pick(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new RangeError('Cannot pick from an empty collection.');
    }
    return items[this.integer(0, items.length)];
  }

  /**
   * Fisher-Yates shuffle. The input is mutated and returned.
   * @template T
   * @param {T[]} items
   * @returns {T[]}
   */
  shuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const other = this.integer(0, index + 1);
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  }

  /**
   * Derive an independent, stable stream without consuming this stream.
   * @param {string | number} label
   * @returns {Rng}
   */
  fork(label) {
    return new Rng(`${String(this.seed)}:${String(label)}`);
  }
}

/** @param {string | number} seed @returns {Rng} */
export function createRng(seed = 'tessera') {
  return new Rng(seed);
}
