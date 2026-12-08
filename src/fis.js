/**
 * Motor de inferencia difusa tipo Mamdani [2].
 *
 * - Operador Y: mínimo.
 * - Implicación: recorte (mínimo) del conjunto de salida a la fuerza de la regla.
 * - Agregación: máximo.
 * - Defuzzificación: centroide sobre el universo discretizado.
 */

/**
 * @typedef {Object} Variable
 * @property {string} nombre
 * @property {[number, number]} rango    universo de discurso [mín, máx]
 * @property {Record<string, (x: number) => number>} conjuntos
 */

/**
 * @typedef {Object} Regla
 * @property {Record<string, string>} si      variable → conjunto (antecedentes unidos con Y)
 * @property {string} entonces                conjunto de la variable de salida
 */

export class SistemaMamdani {
  /**
   * @param {Object} config
   * @param {Variable[]} config.entradas
   * @param {Variable} config.salida
   * @param {Regla[]} config.reglas
   * @param {number} [config.paso=0.1] resolución del universo de salida
   */
  constructor({ entradas, salida, reglas, paso = 0.1 }) {
    this.entradas = new Map(entradas.map((v) => [v.nombre, v]));
    this.salida = salida;
    this.reglas = reglas;
    this.paso = paso;
    this.#validar();

    const [min, max] = salida.rango;
    const n = Math.round((max - min) / paso);
    this.universo = Array.from({ length: n + 1 }, (_, i) => min + i * paso);
  }

  #validar() {
    for (const [i, regla] of this.reglas.entries()) {
      for (const [variable, conjunto] of Object.entries(regla.si)) {
        const v = this.entradas.get(variable);
        if (!v) throw new Error(`Regla ${i + 1}: la variable "${variable}" no existe`);
        if (!v.conjuntos[conjunto]) throw new Error(`Regla ${i + 1}: "${variable}" no tiene el conjunto "${conjunto}"`);
      }
      if (!this.salida.conjuntos[regla.entonces]) {
        throw new Error(`Regla ${i + 1}: la salida no tiene el conjunto "${regla.entonces}"`);
      }
    }
  }

  /** Recorta un valor al rango de su variable. */
  static acotar(x, [min, max]) {
    return Math.min(max, Math.max(min, x));
  }

  /**
   * Grado de pertenencia de cada entrada a cada uno de sus conjuntos.
   * @param {Record<string, number>} valores
   * @returns {Record<string, Record<string, number>>}
   */
  fuzzificar(valores) {
    const resultado = {};
    for (const [nombre, variable] of this.entradas) {
      if (typeof valores[nombre] !== 'number' || Number.isNaN(valores[nombre])) {
        throw new TypeError(`Falta el valor numérico de "${nombre}"`);
      }
      const x = SistemaMamdani.acotar(valores[nombre], variable.rango);
      resultado[nombre] = Object.fromEntries(
        Object.entries(variable.conjuntos).map(([conjunto, mu]) => [conjunto, mu(x)]),
      );
    }
    return resultado;
  }

  /**
   * Evalúa el sistema completo.
   * @param {Record<string, number>} valores
   */
  evaluar(valores) {
    const pertenencias = this.fuzzificar(valores);

    // Fuerza de cada regla: mínimo de sus antecedentes (operador Y).
    const activaciones = this.reglas.map((regla) => ({
      ...regla,
      fuerza: Math.min(...Object.entries(regla.si).map(([v, c]) => pertenencias[v][c])),
    }));

    // Fuerza por conjunto de salida: máximo de las reglas que lo activan.
    const fuerzaSalida = Object.fromEntries(Object.keys(this.salida.conjuntos).map((c) => [c, 0]));
    for (const { entonces, fuerza } of activaciones) {
      fuerzaSalida[entonces] = Math.max(fuerzaSalida[entonces], fuerza);
    }

    // Agregación (máximo de los conjuntos recortados) y centroide.
    let numerador = 0;
    let denominador = 0;
    for (const x of this.universo) {
      let mu = 0;
      for (const [conjunto, fuerza] of Object.entries(fuerzaSalida)) {
        if (fuerza > 0) mu = Math.max(mu, Math.min(fuerza, this.salida.conjuntos[conjunto](x)));
      }
      numerador += x * mu;
      denominador += mu;
    }
    if (denominador === 0) {
      throw new Error('Ninguna regla se activó: revisa que las funciones de pertenencia cubran todo el universo');
    }
    const valor = numerador / denominador;

    // Pertenencia del valor final a cada categoría y etiqueta ganadora.
    const categorias = Object.fromEntries(
      Object.entries(this.salida.conjuntos).map(([c, mu]) => [c, mu(valor)]),
    );
    const etiqueta = Object.entries(categorias).reduce((a, b) => (b[1] > a[1] ? b : a))[0];

    return { valor, etiqueta, categorias, pertenencias, activaciones, fuerzaSalida };
  }
}
