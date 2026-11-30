import test from 'node:test';
import assert from 'node:assert/strict';
import {
  StreamlineGrid, createFlowField, createScalarField, distanceToPolyline,
  integrateStreamline, rk4Step,
} from '../src/index.js';

const close = (actual, expected, tolerance = 1e-8) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test('scalar and vector fields are smooth, bounded and deterministic', () => {
  const a = createScalarField({ seed: 'field', scale: 80 });
  const b = createScalarField({ seed: 'field', scale: 80 });
  const c = createScalarField({ seed: 'other', scale: 80 });
  for (const point of [{ x: 0, y: 0 }, { x: 12.34, y: -56.7 }, { x: 800, y: 200 }]) {
    const value = a(point);
    assert.equal(value, b(point));
    assert.notEqual(value, c(point));
    assert.ok(value >= -1 && value <= 1);
    close(a({ x: point.x - 1e-5, y: point.y }), a({ x: point.x + 1e-5, y: point.y }), 0.001);
  }
  const flowA = createFlowField({ seed: 'flow' });
  const flowB = createFlowField({ seed: 'flow' });
  assert.deepEqual(flowA({ x: 20, y: 30 }), flowB({ x: 20, y: 30 }));
  close(Math.hypot(flowA({ x: 20, y: 30 }).x, flowA({ x: 20, y: 30 }).y), 1);
});

test('RK4 matches the analytic circular field after one step', () => {
  const circular = ({ x, y }) => ({ x: -y, y: x });
  const start = { x: 1, y: 0 };
  const step = 0.1;
  const result = rk4Step(circular, start, step);
  close(result.x, Math.cos(step), 1e-7);
  close(result.y, Math.sin(step), 1e-7);
});

test('RK4 streamlines preserve circular radius and match analytic position', () => {
  const circular = ({ x, y }) => ({ x: -y, y: x });
  const steps = 20;
  const step = 0.08;
  const line = integrateStreamline({ field: circular, start: { x: 1, y: 0 }, step, steps });
  assert.equal(line.length, steps + 1);
  const end = line[line.length - 1];
  close(end.x, Math.cos(step * steps), 1e-5);
  close(end.y, Math.sin(step * steps), 1e-5);
  for (const point of line) close(Math.hypot(point.x, point.y), 1, 1e-5);
});

test('streamline integration supports both directions, bounds and acceptance stops', () => {
  const uniform = () => ({ x: 1, y: 0 });
  const line = integrateStreamline({ field: uniform, start: { x: 5, y: 5 }, step: 1, steps: 3, bidirectional: true });
  assert.deepEqual(line, [{ x: 2, y: 5 }, { x: 3, y: 5 }, { x: 4, y: 5 }, { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 }, { x: 8, y: 5 }]);
  const bounded = integrateStreamline({ field: uniform, start: { x: 5, y: 5 }, step: 2, steps: 10, bounds: { x: 0, y: 0, width: 10, height: 10 } });
  assert.deepEqual(bounded, [{ x: 5, y: 5 }, { x: 7, y: 5 }, { x: 9, y: 5 }]);
  const stopped = integrateStreamline({ field: uniform, start: { x: 0, y: 0 }, step: 1, steps: 10, accept: (point) => point.x < 3 });
  assert.equal(stopped.length, 3);
  assert.throws(() => rk4Step(uniform, { x: 0, y: 0 }, 0), /non-zero/);
});

test('spatial collision index detects points and interpolated line segments', () => {
  const grid = new StreamlineGrid(5);
  const line = [{ x: 0, y: 0 }, { x: 20, y: 0 }];
  assert.equal(grid.isClear(line), true);
  grid.addLine(line);
  assert.equal(grid.hasNearby({ x: 10, y: 3 }), true);
  assert.equal(grid.hasNearby({ x: 10, y: 6 }), false);
  assert.equal(grid.isClear([{ x: 2, y: -10 }, { x: 2, y: -6 }]), true);
  assert.equal(grid.isClear([{ x: 10, y: 10 }, { x: 10, y: 6 }]), true);
  assert.equal(grid.isClear([{ x: 10, y: 4 }, { x: 10, y: 0 }]), false);
  assert.equal(distanceToPolyline({ x: 5, y: 3 }, line), 3);
  assert.equal(distanceToPolyline({ x: 0, y: 0 }, []), Infinity);
});
