/**
 * Clasifica todos los equipos de una tabla de posiciones.
 */
import { crearSistema, NOMBRES_CATEGORIA } from './sistema.js';
import { calcularEntradas } from './tabla.js';

/**
 * @param {Array<Object>} equipos  filas de la tabla (ver tabla.js)
 * @param {ReturnType<typeof crearSistema>} [sistema]
 */
export function clasificarTabla(equipos, sistema = crearSistema()) {
  const resultados = equipos.map((e, i) => {
    const entradas = calcularEntradas(e);
    const r = sistema.evaluar(entradas);
    return {
      posicion: e.posicion ?? i + 1,
      equipo: e.equipo,
      pv: entradas.pv,
      dpp: entradas.dpp,
      indice: r.valor,
      categoria: r.etiqueta,
      nombreCategoria: NOMBRES_CATEGORIA[r.etiqueta],
      pertenencias: r.categorias,
    };
  });
  // Lugar según el índice difuso (1 = mejor).
  const orden = [...resultados].sort((a, b) => b.indice - a.indice);
  orden.forEach((r, i) => { r.lugarDifuso = i + 1; });
  return resultados;
}

/** Rangos de mayor a menor; los empates reciben el rango promedio. */
function rangos(valores) {
  const orden = valores.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  const r = new Array(valores.length);
  for (let i = 0; i < orden.length;) {
    let j = i;
    while (j + 1 < orden.length && orden[j + 1][0] === orden[i][0]) j++;
    for (let k = i; k <= j; k++) r[orden[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}

/**
 * Correlación de Spearman entre la posición en la tabla y el orden que da el
 * índice difuso (1 = mismo orden).
 */
export function correlacionSpearman(resultados) {
  const a = resultados.map((r) => r.posicion);
  const b = rangos(resultados.map((r) => r.indice));
  const media = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma = media(a), mb = media(b);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return num / Math.sqrt(da * db);
}

/** Cuántos equipos quedan en cada categoría. */
export function resumenCategorias(resultados) {
  const conteo = Object.fromEntries(Object.keys(NOMBRES_CATEGORIA).map((c) => [c, 0]));
  for (const r of resultados) conteo[r.categoria] += 1;
  return conteo;
}
