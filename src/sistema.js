/**
 * Definición del sistema difuso para clasificar equipos de la NRL.
 *
 * Entradas:
 *   pv  - porcentaje de victorias, de 0 a 100 %
 *   dpp - diferencia de puntos por partido, acotada a [-20, 20]
 * Salida:
 *   calidad - índice de 0 a 100 con cinco categorías lingüísticas
 */
import { trapezoidal, triangular } from './membership.js';
import { SistemaMamdani } from './fis.js';

export const PV = {
  nombre: 'pv',
  etiqueta: 'Porcentaje de victorias (%)',
  rango: [0, 100],
  conjuntos: {
    bajo: trapezoidal(0, 0, 25, 50),
    medio: triangular(25, 50, 75),
    alto: trapezoidal(50, 75, 100, 100),
  },
  parametros: {
    bajo: [0, 0, 25, 50],
    medio: [25, 50, 75],
    alto: [50, 75, 100, 100],
  },
};

export const DPP = {
  nombre: 'dpp',
  etiqueta: 'Diferencia de puntos por partido',
  rango: [-20, 20],
  conjuntos: {
    negativa: trapezoidal(-20, -20, -10, 0),
    neutra: triangular(-10, 0, 10),
    positiva: trapezoidal(0, 10, 20, 20),
  },
  parametros: {
    negativa: [-20, -20, -10, 0],
    neutra: [-10, 0, 10],
    positiva: [0, 10, 20, 20],
  },
};

export const CALIDAD = {
  nombre: 'calidad',
  etiqueta: 'Índice de calidad (0 a 100)',
  rango: [0, 100],
  conjuntos: {
    muy_malo: triangular(0, 0, 25),
    malo: triangular(0, 25, 50),
    promedio: triangular(25, 50, 75),
    bueno: triangular(50, 75, 100),
    muy_bueno: triangular(75, 100, 100),
  },
  parametros: {
    muy_malo: [0, 0, 25],
    malo: [0, 25, 50],
    promedio: [25, 50, 75],
    bueno: [50, 75, 100],
    muy_bueno: [75, 100, 100],
  },
};

/** Matriz de reglas: filas = PV, columnas = DPP. */
export const MATRIZ_REGLAS = {
  alto: { negativa: 'promedio', neutra: 'bueno', positiva: 'muy_bueno' },
  medio: { negativa: 'malo', neutra: 'promedio', positiva: 'bueno' },
  bajo: { negativa: 'muy_malo', neutra: 'malo', positiva: 'promedio' },
};

export const REGLAS = Object.entries(MATRIZ_REGLAS).flatMap(([pv, fila]) =>
  Object.entries(fila).map(([dpp, salida]) => ({ si: { pv, dpp }, entonces: salida })),
);

export const NOMBRES_CATEGORIA = {
  muy_malo: 'Muy malo',
  malo: 'Malo',
  promedio: 'Promedio',
  bueno: 'Bueno',
  muy_bueno: 'Muy bueno',
};

/** Crea el sistema listo para evaluar. */
export function crearSistema({ paso = 0.1 } = {}) {
  return new SistemaMamdani({ entradas: [PV, DPP], salida: CALIDAD, reglas: REGLAS, paso });
}
