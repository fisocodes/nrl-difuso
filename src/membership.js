/**
 * Funciones de pertenencia.
 *
 * Cada función recibe sus parámetros y devuelve otra función μ(x) con valores
 * entre 0 y 1. Los extremos con pendiente vertical (por ejemplo a === b) se
 * tratan como "hombros": la pertenencia vale 1 desde ese punto.
 */

/**
 * Función triangular con vértices a ≤ b ≤ c.
 * @param {number} a inicio (μ = 0)
 * @param {number} b pico (μ = 1)
 * @param {number} c fin (μ = 0)
 * @returns {(x: number) => number}
 */
export function triangular(a, b, c) {
  return trapezoidal(a, b, b, c);
}

/**
 * Función trapezoidal con vértices a ≤ b ≤ c ≤ d.
 * @param {number} a inicio (μ = 0)
 * @param {number} b inicio de la meseta (μ = 1)
 * @param {number} c fin de la meseta (μ = 1)
 * @param {number} d fin (μ = 0)
 * @returns {(x: number) => number}
 */
export function trapezoidal(a, b, c, d) {
  if (!(a <= b && b <= c && c <= d)) {
    throw new RangeError(`Parámetros inválidos: se esperaba a ≤ b ≤ c ≤ d, se recibió (${a}, ${b}, ${c}, ${d})`);
  }
  return (x) => {
    if (x < a || x > d) return 0;
    if (x >= b && x <= c) return 1;
    if (x < b) return b === a ? 1 : (x - a) / (b - a);
    return d === c ? 1 : (d - x) / (d - c);
  };
}
