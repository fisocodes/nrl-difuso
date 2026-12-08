import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearSistema, REGLAS } from '../src/sistema.js';
import { calcularEntradas, parsearCSV } from '../src/tabla.js';
import { clasificarTabla, correlacionSpearman } from '../src/clasificar.js';
import { readFile } from 'node:fs/promises';

const cerca = (a, b, tol = 0.1) => assert.ok(Math.abs(a - b) <= tol, `${a} no está cerca de ${b}`);

test('la base tiene 9 reglas', () => {
  assert.equal(REGLAS.length, 9);
});

test('ejemplo del documento: PV 70 %, DPP +7 → 72.6, bueno', () => {
  const r = crearSistema().evaluar({ pv: 70, dpp: 7 });
  cerca(r.pertenencias.pv.medio, 0.2, 1e-9);
  cerca(r.pertenencias.pv.alto, 0.8, 1e-9);
  cerca(r.pertenencias.dpp.neutra, 0.3, 1e-9);
  cerca(r.pertenencias.dpp.positiva, 0.7, 1e-9);
  cerca(r.fuerzaSalida.muy_bueno, 0.7, 1e-9);
  cerca(r.fuerzaSalida.bueno, 0.3, 1e-9);
  cerca(r.fuerzaSalida.promedio, 0.2, 1e-9);
  cerca(r.valor, 72.6);
  assert.equal(r.etiqueta, 'bueno');
});

test('los valores fuera del rango se acotan', () => {
  const s = crearSistema();
  cerca(s.evaluar({ pv: 80, dpp: 35 }).valor, s.evaluar({ pv: 80, dpp: 20 }).valor, 1e-9);
});

test('el índice crece con PV y con DPP', () => {
  const s = crearSistema();
  let anterior = -Infinity;
  for (let pv = 0; pv <= 100; pv += 10) {
    const v = s.evaluar({ pv, dpp: 0 }).valor;
    assert.ok(v >= anterior - 1e-9, `no monótono en pv=${pv}`);
    anterior = v;
  }
  anterior = -Infinity;
  for (let dpp = -20; dpp <= 20; dpp += 4) {
    const v = s.evaluar({ pv: 50, dpp }).valor;
    assert.ok(v >= anterior - 1e-9, `no monótono en dpp=${dpp}`);
    anterior = v;
  }
});

test('un equipo neutro queda en promedio (50)', () => {
  const r = crearSistema().evaluar({ pv: 50, dpp: 0 });
  cerca(r.valor, 50, 1e-6);
  assert.equal(r.etiqueta, 'promedio');
});

test('cálculo de entradas: empates valen media victoria', () => {
  const e = calcularEntradas({ jugados: 10, ganados: 6, empatados: 1, favor: 240, contra: 170 });
  cerca(e.pv, 65, 1e-9);
  cerca(e.dpp, 7, 1e-9);
});

test('CSV inválido lanza error', () => {
  assert.throws(() => parsearCSV('equipo,jugados\nA,1'), /Falta la columna/);
});

test('tabla 2026: resultados esperados', async () => {
  const texto = await readFile(new URL('../data/tabla_2026_final.csv', import.meta.url), 'utf8');
  const r = clasificarTabla(parsearCSV(texto));
  assert.equal(r.length, 17);
  const por = Object.fromEntries(r.map((x) => [x.equipo, x]));
  assert.equal(por.Panthers.categoria, 'muy_bueno');
  assert.equal(por.Dragons.categoria, 'muy_malo');
  assert.equal(por.Knights.categoria, 'promedio');
  cerca(por.Panthers.indice, 91.7);
  cerca(por['Sea Eagles'].indice, 55.3);
  // Sea Eagles (9.º) supera a Cowboys (8.º) en el índice difuso.
  assert.ok(por['Sea Eagles'].indice > por.Cowboys.indice);
  cerca(correlacionSpearman(r), 0.992, 0.001);
});
