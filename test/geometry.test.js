import test from 'node:test';
import assert from 'node:assert/strict';
import {
  add, clamp, clipPolygonHalfPlane, containsPoint, cross, distance, distanceToSegment,
  dot, equals, fromAngle, lerp, lerpVector, magnitude, mapRange, normalize, pointInPolygon,
  polygonCentroid, rectanglePolygon, rotate, scale, scalePolygon, signedPolygonArea, smoothstep,
  subtract, vec,
} from '../src/index.js';

const close = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test('vector arithmetic, normalization and rotation are correct', () => {
  assert.deepEqual(add(vec(2, 3), vec(-1, 4)), { x: 1, y: 7 });
  assert.deepEqual(subtract(vec(2, 3), vec(-1, 4)), { x: 3, y: -1 });
  assert.deepEqual(scale(vec(2, -3), 2), { x: 4, y: -6 });
  assert.equal(dot(vec(2, 3), vec(4, -1)), 5);
  assert.equal(cross(vec(2, 0), vec(0, 3)), 6);
  assert.equal(magnitude(vec(3, 4)), 5);
  assert.equal(distance(vec(0, 0), vec(3, 4)), 5);
  assert.ok(equals(normalize(vec(3, 4)), { x: 0.6, y: 0.8 }));
  assert.deepEqual(normalize(vec()), { x: 0, y: 0 });
  assert.ok(equals(fromAngle(Math.PI / 2), { x: 0, y: 1 }));
  assert.ok(equals(rotate(vec(2, 1), Math.PI, vec(1, 1)), { x: 0, y: 1 }));
  assert.deepEqual(lerpVector(vec(0, 10), vec(10, 20), 0.25), { x: 2.5, y: 12.5 });
});

test('scalar and bounds helpers handle endpoints and degenerate ranges', () => {
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(lerp(10, 20, 0.3), 13);
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(2), 1);
  assert.equal(smoothstep(0.5), 0.5);
  assert.equal(mapRange(5, 0, 10, 0, 100), 50);
  assert.throws(() => mapRange(1, 2, 2, 0, 1), /zero length/);
  const bounds = { x: 10, y: 20, width: 100, height: 50 };
  assert.equal(containsPoint({ x: 15, y: 25 }, bounds, 5), true);
  assert.equal(containsPoint({ x: 10, y: 25 }, bounds, 5), false);
});

test('distance-to-segment handles projection, endpoints and zero length', () => {
  close(distanceToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 3);
  close(distanceToSegment({ x: -3, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 5);
  close(distanceToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 }), 5);
});

test('polygon predicates, area, centroid and scaling work', () => {
  const square = rectanglePolygon({ x: 0, y: 0, width: 10, height: 10 });
  assert.equal(pointInPolygon({ x: 5, y: 5 }, square), true);
  assert.equal(pointInPolygon({ x: 15, y: 5 }, square), false);
  assert.equal(signedPolygonArea(square), 100);
  assert.deepEqual(polygonCentroid(square), { x: 5, y: 5 });
  assert.deepEqual(scalePolygon(square, { x: 5, y: 5 }, 0.5), [
    { x: 2.5, y: 2.5 }, { x: 7.5, y: 2.5 }, { x: 7.5, y: 7.5 }, { x: 2.5, y: 7.5 },
  ]);
  assert.deepEqual(polygonCentroid([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }]), { x: 2, y: 0 });
});

test('half-plane clipping keeps the correct convex region', () => {
  const square = rectanglePolygon({ x: 0, y: 0, width: 10, height: 10 });
  const clipped = clipPolygonHalfPlane(square, { x: 1, y: 0 }, 4);
  assert.deepEqual(clipped, [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 10 }, { x: 0, y: 10 }]);
  assert.equal(signedPolygonArea(clipped), 40);
  assert.deepEqual(clipPolygonHalfPlane(square, { x: 1, y: 0 }, -1), []);
});
