import test from 'node:test';
import assert from 'node:assert/strict';
import { poissonDisc } from '../src/index.js';

test('Poisson-disc samples obey bounds and minimum distance for several seeds', () => {
  for (const seed of ['alpha', 'beta', 42]) {
    const width = 240;
    const height = 160;
    const radius = 18;
    const margin = 7;
    const points = poissonDisc({ width, height, radius, margin, seed });
    assert.ok(points.length > 20);
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      assert.ok(point.x >= margin && point.x <= width - margin);
      assert.ok(point.y >= margin && point.y <= height - margin);
      for (let other = index + 1; other < points.length; other += 1) {
        const distance = Math.hypot(point.x - points[other].x, point.y - points[other].y);
        assert.ok(distance >= radius - 1e-7, `${seed}: ${distance} < ${radius}`);
      }
    }
  }
});

test('Poisson-disc output is reproducible and seed-sensitive', () => {
  const options = { width: 180, height: 120, radius: 20, seed: 'same' };
  assert.deepEqual(poissonDisc(options), poissonDisc(options));
  assert.notDeepEqual(poissonDisc(options), poissonDisc({ ...options, seed: 'other' }));
});

test('Poisson-disc maxPoints and invalid options are enforced', () => {
  assert.equal(poissonDisc({ width: 100, height: 100, radius: 10, maxPoints: 1 }).length, 1);
  assert.throws(() => poissonDisc({ width: 0, height: 100, radius: 10 }), /positive/);
  assert.throws(() => poissonDisc({ width: 100, height: 100, radius: -1 }), /positive/);
  assert.throws(() => poissonDisc({ width: 100, height: 100, radius: 10, margin: 50 }), /no usable/);
  assert.throws(() => poissonDisc({ width: 100, height: 100, radius: 10, k: 0 }), /positive integer/);
});
