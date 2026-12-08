// Uso:
//   node src/index.js [tabla.csv]       clasifica todos los equipos de la tabla
//   node src/index.js --equipo 70 7     evalúa un equipo con PV = 70 % y DPP = +7
import { readFileSync } from 'node:fs';
import { parse } from 'csv-parse/sync';
import { sampleRankCorrelation } from 'simple-statistics';
import { evaluar } from './sistema.js';

const args = process.argv.slice(2);

if (args[0] === '--equipo') {
  const [pv, dpp] = args.slice(1).map(Number);
  const r = evaluar(pv, dpp);
  console.log(`PV = ${pv} %, DPP = ${dpp} → índice ${r.indice.toFixed(1)}: ${r.categoria}`);
} else {
  const ruta = args[0] ?? 'data/tabla_2026_final.csv';
  const equipos = parse(readFileSync(ruta), { columns: true, comment: '#', cast: true, skip_empty_lines: true });

  const resultados = equipos.map((e) => {
    const pv = ((e.ganados + 0.5 * e.empatados) / e.jugados) * 100;
    const dpp = (e.favor - e.contra) / e.jugados;
    const { indice, categoria } = evaluar(pv, dpp);
    return { Pos: e.posicion, Equipo: e.equipo, 'PV (%)': +pv.toFixed(1), DPP: +dpp.toFixed(1), Índice: +indice.toFixed(1), Categoría: categoria };
  });

  console.table(resultados);
  // Spearman entre la posición y el índice (índice negativo para que 1 = mismo orden).
  const rho = sampleRankCorrelation(resultados.map((r) => r.Pos), resultados.map((r) => -r.Índice));
  console.log(`Correlación de Spearman entre la posición y el índice: ${rho.toFixed(3)}`);
}
