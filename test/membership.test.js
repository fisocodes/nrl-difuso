import { test } from 'node:test';
import assert from 'node:assert/strict';
import { triangular, trapezoidal } from '../src/membership.js';

test('triangular: vértices, pendientes y fuera del soporte', () => {
  const mu = triangular(25, 50, 75);
  assert.equal(mu(25), 0);
  assert.equal(mu(50), 1);
  assert.equal(mu(75), 0);
  assert.equal(mu(37.5), 0.5);
  assert.equal(mu(60), 0.6);
  assert.equal(mu(10), 0);
  assert.equal(mu(90), 0);
});

test('trapezoidal: meseta y hombros', () => {
  const bajo = trapezoidal(0, 0, 25, 50);
  assert.equal(bajo(0), 1);
  assert.equal(bajo(25), 1);
  assert.equal(bajo(37.5), 0.5);
  assert.equal(bajo(50), 0);
  const alto = trapezoidal(50, 75, 100, 100);
  assert.equal(alto(100), 1);
  assert.equal(alto(70), 0.8);
});

test('parámetros desordenados lanzan error', () => {
  assert.throws(() => trapezoidal(0, 10, 5, 20), RangeError);
});
