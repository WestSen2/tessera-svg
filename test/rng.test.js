import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashSeed } from '../src/index.js';

test('seeded RNG reproduces long sequences exactly', () => {
  const a = createRng('repeatable');
  const b = createRng('repeatable');
  const c = createRng('different');
  const sequenceA = Array.from({ length: 256 }, () => a.next());
  const sequenceB = Array.from({ length: 256 }, () => b.next());
  const sequenceC = Array.from({ length: 256 }, () => c.next());
  assert.deepEqual(sequenceA, sequenceB);
  assert.notDeepEqual(sequenceA, sequenceC);
  assert.ok(sequenceA.every((value) => value >= 0 && value < 1));
});

test('numeric and textual seeds have stable 32-bit hashes', () => {
  assert.equal(hashSeed(42), hashSeed(42));
  assert.equal(hashSeed('tessera'), hashSeed('tessera'));
  assert.ok(Number.isInteger(hashSeed('seed')));
  assert.ok(hashSeed('seed') >= 0 && hashSeed('seed') <= 0xffffffff);
  assert.throws(() => createRng(Number.NaN), /finite number or a string/);
});

test('range, integer, chance and pick respect their contracts', () => {
  const rng = createRng(7);
  for (let index = 0; index < 500; index += 1) {
    assert.ok(rng.range(-4, 9) >= -4 && rng.range(-4, 9) < 9);
    const integer = rng.integer(-3, 4);
    assert.ok(Number.isInteger(integer) && integer >= -3 && integer < 4);
    assert.ok(['a', 'b', 'c'].includes(rng.pick(['a', 'b', 'c'])));
  }
  assert.equal(createRng(1).chance(0), false);
  assert.equal(createRng(1).chance(1), true);
  assert.throws(() => rng.integer(2, 2), /maxExclusive/);
  assert.throws(() => rng.pick([]), /empty/);
  assert.throws(() => rng.chance(2), /between 0 and 1/);
});

test('shuffle and fork are deterministic and fork does not consume parent', () => {
  const parent = createRng('parent');
  const control = createRng('parent');
  const forkA = parent.fork('child');
  const forkB = createRng('parent').fork('child');
  assert.deepEqual(Array.from({ length: 10 }, () => forkA.next()), Array.from({ length: 10 }, () => forkB.next()));
  assert.equal(parent.next(), control.next());
  const shuffledA = createRng('shuffle').shuffle([1, 2, 3, 4, 5, 6]);
  const shuffledB = createRng('shuffle').shuffle([1, 2, 3, 4, 5, 6]);
  assert.deepEqual(shuffledA, shuffledB);
  assert.deepEqual([...shuffledA].sort(), [1, 2, 3, 4, 5, 6]);
});
