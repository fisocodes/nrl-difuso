#!/usr/bin/env node
/**
 * Uso:
 *   node src/cli.js <tabla.csv> [--json] [--detalle]
 *   node src/cli.js --equipo <pv> <dpp>
 */
import { parseArgs } from 'node:util';
import { leerTabla } from './tabla.js';
import { clasificarTabla, correlacionSpearman, resumenCategorias } from './clasificar.js';
import { crearSistema, NOMBRES_CATEGORIA } from './sistema.js';

const AYUDA = `Clasificación difusa de equipos de la NRL

Uso:
  node src/cli.js <tabla.csv> [--json] [--detalle]
  node src/cli.js --equipo <pv> <dpp>

Opciones:
  --json       imprime los resultados en JSON
  --detalle    muestra la pertenencia a cada categoría
  --equipo     evalúa un solo equipo a partir de PV (%) y DPP
  -h, --help   muestra esta ayuda`;

const f1 = (n) => n.toFixed(1);
const signo = (n) => (n >= 0 ? '+' : '') + n.toFixed(1);

function pertenenciasTexto(p) {
  return Object.entries(p)
    .filter(([, v]) => v > 0.005)
    .map(([c, v]) => `${NOMBRES_CATEGORIA[c]} ${v.toFixed(2)}`)
    .join(' · ');
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    allowNegative: true,
    options: {
      json: { type: 'boolean', default: false },
      detalle: { type: 'boolean', default: false },
      equipo: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help || positionals.length === 0) {
    console.log(AYUDA);
    return;
  }

  if (values.equipo) {
    const [pv, dpp] = positionals.map(Number);
    if (!Number.isFinite(pv) || !Number.isFinite(dpp)) throw new Error('Uso: --equipo <pv> <dpp>');
    const r = crearSistema().evaluar({ pv, dpp });
    if (values.json) {
      console.log(JSON.stringify({ pv, dpp, indice: r.valor, categoria: r.etiqueta, pertenencias: r.categorias }, null, 2));
    } else {
      console.log(`PV = ${f1(pv)} %, DPP = ${signo(dpp)} → índice ${f1(r.valor)}: ${NOMBRES_CATEGORIA[r.etiqueta]}`);
      console.log(`Pertenencias: ${pertenenciasTexto(r.categorias)}`);
    }
    return;
  }

  const resultados = clasificarTabla(await leerTabla(positionals[0]));
  if (values.json) {
    console.log(JSON.stringify(resultados, null, 2));
    return;
  }

  const filas = resultados.map((r) => [
    String(r.posicion),
    r.equipo,
    f1(r.pv),
    signo(r.dpp),
    f1(r.indice),
    r.nombreCategoria,
    ...(values.detalle ? [pertenenciasTexto(r.pertenencias)] : []),
  ]);
  const encabezado = ['Pos', 'Equipo', 'PV (%)', 'DPP', 'Índice', 'Categoría', ...(values.detalle ? ['Pertenencias'] : [])];
  const anchos = encabezado.map((h, j) => Math.max(h.length, ...filas.map((f) => f[j].length)));
  const linea = (f) => f.map((c, j) => (j === 1 || j >= 5 ? c.padEnd(anchos[j]) : c.padStart(anchos[j]))).join('  ');
  console.log(linea(encabezado));
  console.log(anchos.map((a) => '─'.repeat(a)).join('  '));
  filas.forEach((f) => console.log(linea(f)));

  const conteo = resumenCategorias(resultados);
  console.log('\n' + Object.entries(conteo).map(([c, n]) => `${NOMBRES_CATEGORIA[c]}: ${n}`).join(' · '));
  console.log(`Correlación de Spearman entre la posición en la tabla y el índice: ${correlacionSpearman(resultados).toFixed(3)}`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
