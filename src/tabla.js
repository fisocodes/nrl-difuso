/**
 * Lectura de la tabla de posiciones y cálculo de las variables de entrada.
 */
import { readFile } from 'node:fs/promises';

const COLUMNAS = ['equipo', 'jugados', 'ganados', 'empatados', 'perdidos', 'byes', 'favor', 'contra'];

/**
 * Convierte el texto de un CSV con encabezado en una lista de equipos.
 * Columnas obligatorias: equipo, jugados, ganados, empatados, favor, contra.
 * @param {string} texto
 */
export function parsearCSV(texto) {
  const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (lineas.length < 2) throw new Error('El CSV no tiene filas de datos');
  const encabezado = lineas[0].split(',').map((c) => c.trim().toLowerCase());
  for (const c of ['equipo', 'jugados', 'ganados', 'empatados', 'favor', 'contra']) {
    if (!encabezado.includes(c)) throw new Error(`Falta la columna "${c}" en el CSV`);
  }
  return lineas.slice(1).map((linea, i) => {
    const celdas = linea.split(',').map((c) => c.trim());
    const fila = Object.fromEntries(encabezado.map((c, j) => [c, celdas[j]]));
    const equipo = { equipo: fila.equipo };
    for (const c of COLUMNAS.slice(1)) {
      if (fila[c] === undefined) continue;
      const n = Number(fila[c]);
      if (!Number.isFinite(n)) throw new Error(`Fila ${i + 2}: "${c}" no es un número (${fila[c]})`);
      equipo[c] = n;
    }
    if (fila.posicion !== undefined) equipo.posicion = Number(fila.posicion);
    return equipo;
  });
}

/** Lee un archivo CSV de tabla de posiciones. */
export async function leerTabla(ruta) {
  return parsearCSV(await readFile(ruta, 'utf8'));
}

/**
 * Porcentaje de victorias (un empate vale media victoria) y diferencia de
 * puntos por partido. No se usan los puntos de competición porque cada bye
 * suma 2 puntos sin jugar.
 */
export function calcularEntradas({ jugados, ganados, empatados = 0, favor, contra }) {
  if (!(jugados > 0)) throw new RangeError('El equipo debe tener al menos un partido jugado');
  return {
    pv: ((ganados + 0.5 * empatados) / jugados) * 100,
    dpp: (favor - contra) / jugados,
  };
}
