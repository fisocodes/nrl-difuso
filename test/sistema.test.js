import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluar } from '../src/sistema.js';

const cerca = (a, b, tol = 0.1) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);

test('ejemplo del reporte: PV 70 %, DPP +7 → 72.6, Bueno', () => {
  const r = evaluar(70, 7);
  cerca(r.indice, 72.6);
  assert.equal(r.categoria, 'Bueno');
});

test('un equipo neutro (50 %, 0) queda en 50, Promedio', () => {
  const r = evaluar(50, 0);
  cerca(r.indice, 50, 1e-6);
  assert.equal(r.categoria, 'Promedio');
});

test('los extremos dan Muy bueno y Muy malo', () => {
  assert.equal(evaluar(75, 14).categoria, 'Muy bueno');
  assert.equal(evaluar(20.8, -13.5).categoria, 'Muy malo');
});

test('la DPP fuera de rango se acota a ±20', () => {
  cerca(evaluar(80, 35).indice, evaluar(80, 20).indice, 1e-9);
});
