// Sistema difuso tipo Mamdani para clasificar equipos de la NRL.
// Las funciones de pertenencia vienen de la librería es6-fuzz.
import { Triangle, Trapezoid } from 'es6-fuzz';

export const conjuntos = {
  pv: {
    bajo: new Trapezoid(0, 0, 25, 50),
    medio: new Triangle(25, 50, 75),
    alto: new Trapezoid(50, 75, 100, 100),
  },
  dpp: {
    negativa: new Trapezoid(-20, -20, -10, 0),
    neutra: new Triangle(-10, 0, 10),
    positiva: new Trapezoid(0, 10, 20, 20),
  },
  calidad: {
    'Muy malo': new Triangle(0, 0, 25),
    Malo: new Triangle(0, 25, 50),
    Promedio: new Triangle(25, 50, 75),
    Bueno: new Triangle(50, 75, 100),
    'Muy bueno': new Triangle(75, 100, 100),
  },
};

// Base de reglas: filas = PV, columnas = DPP.
export const reglas = {
  alto: { negativa: 'Promedio', neutra: 'Bueno', positiva: 'Muy bueno' },
  medio: { negativa: 'Malo', neutra: 'Promedio', positiva: 'Bueno' },
  bajo: { negativa: 'Muy malo', neutra: 'Malo', positiva: 'Promedio' },
};

const fuzzificar = (sets, x) =>
  Object.fromEntries(Object.entries(sets).map(([nombre, f]) => [nombre, f.fuzzify(x)]));

/** Evalúa un equipo a partir de su % de victorias (pv) y su diferencia de puntos por partido (dpp). */
export function evaluar(pv, dpp) {
  dpp = Math.max(-20, Math.min(20, dpp));
  const muPV = fuzzificar(conjuntos.pv, pv);
  const muDPP = fuzzificar(conjuntos.dpp, dpp);

  // Fuerza de cada categoría: operador Y = mínimo, agregación = máximo.
  const fuerza = {};
  for (const [a, fila] of Object.entries(reglas)) {
    for (const [b, salida] of Object.entries(fila)) {
      fuerza[salida] = Math.max(fuerza[salida] ?? 0, Math.min(muPV[a], muDPP[b]));
    }
  }

  // Centroide del conjunto agregado (universo 0 a 100, paso 0.1).
  let num = 0;
  let den = 0;
  for (let i = 0; i <= 1000; i++) {
    const x = i / 10;
    const mu = Math.max(...Object.entries(fuerza).map(([c, f]) => Math.min(f, conjuntos.calidad[c].fuzzify(x))));
    num += x * mu;
    den += mu;
  }
  const indice = num / den;

  const pertenencias = fuzzificar(conjuntos.calidad, indice);
  const categoria = Object.keys(pertenencias).reduce((a, b) => (pertenencias[b] > pertenencias[a] ? b : a));
  return { indice, categoria, pertenencias };
}
