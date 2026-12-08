/**
 * Genera las figuras del reporte en SVG (carpeta figuras/).
 *   1. funciones_pertenencia.svg  - conjuntos difusos de entradas y salida
 *   2. superficie.svg              - índice de calidad sobre PV × DPP con los equipos
 *   3. indice_equipos.svg          - índice de cada equipo de la tabla
 *
 * Uso: node src/figuras.js [tabla.csv]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { PV, DPP, CALIDAD, crearSistema, NOMBRES_CATEGORIA } from './sistema.js';
import { leerTabla } from './tabla.js';
import { clasificarTabla } from './clasificar.js';

const VERDE = '#24501e';
const TEXTO = '#1f2a1d';
const GRIS = '#6b7468';
const REJILLA = '#e3e8e1';
const FUENTE = 'DejaVu Sans, Arial, sans-serif';
const COLOR_CATEGORIA = {
  muy_bueno: '#24501e',
  bueno: '#6f9a5f',
  promedio: '#b9bfb4',
  malo: '#d99a6c',
  muy_malo: '#b0561e',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const texto = (x, y, s, attrs = '') =>
  `<text x="${x}" y="${y}" font-family="${FUENTE}" ${/\bfill=/.test(attrs) ? '' : `fill="${TEXTO}" `}${attrs}>${esc(s)}</text>`;

/** Figura 1: tres paneles con las funciones de pertenencia. */
function figuraPertenencia() {
  const W = 900, panelH = 190, top0 = 60, left = 70, right = 860;
  const paneles = [
    { v: PV, titulo: 'Entrada 1: porcentaje de victorias, PV (%)' },
    { v: DPP, titulo: 'Entrada 2: diferencia de puntos por partido, DPP' },
    { v: CALIDAD, titulo: 'Salida: índice de calidad (0 a 100)' },
  ];
  const nombres = { ...NOMBRES_CATEGORIA, bajo: 'Bajo', medio: 'Medio', alto: 'Alto', negativa: 'Negativa', neutra: 'Neutra', positiva: 'Positiva' };
  let svg = '';
  paneles.forEach(({ v, titulo }, p) => {
    const y0 = top0 + p * panelH;
    const yTop = y0 + 45, yBase = y0 + 140;
    const [lo, hi] = v.rango;
    const X = (x) => left + ((x - lo) / (hi - lo)) * (right - left);
    svg += texto(20, y0 + 5, titulo, 'font-size="15" font-weight="bold"');
    svg += `<line x1="${left}" x2="${right}" y1="${yTop}" y2="${yTop}" stroke="${REJILLA}"/>`;
    svg += `<line x1="${left}" x2="${right}" y1="${yBase}" y2="${yBase}" stroke="${GRIS}"/>`;
    svg += texto(left - 10, yTop + 4, '1', `font-size="12" text-anchor="end" fill="${GRIS}"`);
    svg += texto(left - 10, yBase + 4, '0', `font-size="12" text-anchor="end" fill="${GRIS}"`);
    for (let k = 0; k <= 4; k++) {
      const x = lo + (k * (hi - lo)) / 4;
      svg += texto(X(x), yBase + 20, x, `font-size="12" text-anchor="middle" fill="${GRIS}"`);
    }
    const claves = Object.keys(v.parametros);
    claves.forEach((c, i) => {
      const prm = v.parametros[c];
      const [a, b, cc, d] = prm.length === 3 ? [prm[0], prm[1], prm[1], prm[2]] : prm;
      const op = 0.35 + (0.65 * i) / (claves.length - 1);
      const pts = `${X(a)},${yBase} ${X(b)},${yTop} ${X(cc)},${yTop} ${X(d)},${yBase}`;
      svg += `<polygon points="${pts}" fill="${VERDE}" fill-opacity="${(op * 0.16).toFixed(3)}" stroke="${VERDE}" stroke-opacity="${op.toFixed(2)}" stroke-width="2.5"/>`;
      const mid = (b + cc) / 2;
      const anchor = mid <= lo ? 'start' : mid >= hi ? 'end' : 'middle';
      svg += texto(X(mid), yTop - 9, nombres[c], `font-size="13" text-anchor="${anchor}"`);
    });
  });
  const H = top0 + 3 * panelH - 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="white"/>
${texto(20, 28, 'Funciones de pertenencia: 3 conjuntos por entrada y 5 en la salida', 'font-size="18" font-weight="bold"')}
${svg}</svg>`;
}

/** Interpola entre dos colores hex. */
function mezcla(c1, c2, t) {
  const a = [1, 3, 5].map((i) => parseInt(c1.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(c2.slice(i, i + 2), 16));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function colorIndice(v) {
  // 0 → naranja, 50 → gris claro, 100 → verde
  return v < 50 ? mezcla('#b0561e', '#eef0ec', v / 50) : mezcla('#eef0ec', '#24501e', (v - 50) / 50);
}

/** Figura 2: superficie de control con los equipos encima. */
function figuraSuperficie(resultados) {
  const sistema = crearSistema({ paso: 0.5 });
  const W = 900, H = 640, left = 80, right = 760, top = 70, bottom = 570;
  const X = (pv) => left + (pv / 100) * (right - left);
  const Y = (dpp) => bottom - ((dpp + 20) / 40) * (bottom - top);
  const nx = 50, ny = 40;
  let celdas = '';
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const pv = ((i + 0.5) / nx) * 100;
      const dpp = -20 + ((j + 0.5) / ny) * 40;
      const v = sistema.evaluar({ pv, dpp }).valor;
      const x0 = X((i / nx) * 100), x1 = X(((i + 1) / nx) * 100);
      const y0 = Y(-20 + ((j + 1) / ny) * 40), y1 = Y(-20 + (j / ny) * 40);
      celdas += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0 + 0.6).toFixed(1)}" height="${(y1 - y0 + 0.6).toFixed(1)}" fill="${colorIndice(v)}"/>`;
    }
  }
  let ejes = '';
  for (let pv = 0; pv <= 100; pv += 25) ejes += texto(X(pv), bottom + 22, pv, `font-size="13" text-anchor="middle" fill="${GRIS}"`);
  for (let d = -20; d <= 20; d += 10) ejes += texto(left - 10, Y(d) + 4, (d > 0 ? '+' : '') + d, `font-size="13" text-anchor="end" fill="${GRIS}"`);
  ejes += texto((left + right) / 2, bottom + 48, 'Porcentaje de victorias, PV (%)', 'font-size="14" text-anchor="middle"');
  ejes += texto(22, (top + bottom) / 2, 'Diferencia de puntos por partido, DPP', `font-size="14" text-anchor="middle" transform="rotate(-90 22 ${(top + bottom) / 2})"`);

  // Equipos: punto y nombre. Desplazamientos manuales para evitar encimar etiquetas.
  const desplazamiento = {
    Panthers: [8, -6, 'start'], Warriors: [8, 14, 'start'], Dolphins: [8, -4, 'start'],
    Roosters: [8, 16, 'start'], Sharks: [-8, -8, 'end'], Rabbitohs: [-8, 14, 'end'],
    Knights: [8, 4, 'start'], Cowboys: [8, 5, 'start'], 'Sea Eagles': [-8, -6, 'end'],
    Storm: [-8, 4, 'end'], Raiders: [-8, 4, 'end'], Bulldogs: [-8, 16, 'end'],
    Eels: [8, 4, 'start'], Broncos: [8, 4, 'start'], 'Wests Tigers': [8, 6, 'start'],
    Titans: [-8, 4, 'end'], Dragons: [8, 4, 'start'],
  };
  let puntos = '';
  for (const r of resultados) {
    const x = X(r.pv), y = Y(Math.max(-20, Math.min(20, r.dpp)));
    const [dx, dy, anchor] = desplazamiento[r.equipo] ?? [8, 4, 'start'];
    puntos += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="white" stroke="${TEXTO}" stroke-width="1.5"/>`;
    puntos += texto((x + dx).toFixed(1), (y + dy).toFixed(1), r.equipo, `font-size="12" text-anchor="${anchor}" font-weight="bold"`);
  }
  // Leyenda de color
  let leyenda = '';
  const lx = 800, ly0 = top, lh = bottom - top;
  for (let k = 0; k < 100; k++) {
    leyenda += `<rect x="${lx}" y="${(ly0 + lh - ((k + 1) / 100) * lh).toFixed(1)}" width="22" height="${(lh / 100 + 0.6).toFixed(1)}" fill="${colorIndice(k + 0.5)}"/>`;
  }
  for (let v = 0; v <= 100; v += 25) leyenda += texto(lx + 30, ly0 + lh - (v / 100) * lh + 4, v, `font-size="12" fill="${GRIS}"`);
  leyenda += texto(lx + 11, ly0 - 12, 'Índice', 'font-size="13" text-anchor="middle"');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="white"/>
${texto(20, 30, 'Superficie de control: el índice sube con las victorias y con la diferencia de puntos', 'font-size="18" font-weight="bold"')}
${texto(20, 52, 'Puntos: equipos de la NRL 2026 al cierre de la temporada regular', `font-size="13" fill="${GRIS}"`)}
${celdas}<rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" fill="none" stroke="${GRIS}"/>
${ejes}${puntos}${leyenda}</svg>`;
}

/** Figura 3: índice difuso de cada equipo, en el orden de la tabla. */
function figuraIndices(resultados) {
  const W = 900, fila = 28, top = 80, left = 150, right = 820;
  const H = top + resultados.length * fila + 70;
  const X = (v) => left + (v / 100) * (right - left);
  let svg = '';
  for (const v of [0, 25, 50, 75, 100]) {
    svg += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 8}" y2="${top + resultados.length * fila}" stroke="${REJILLA}"/>`;
    svg += texto(X(v), top + resultados.length * fila + 20, v, `font-size="12" text-anchor="middle" fill="${GRIS}"`);
  }
  resultados.forEach((r, i) => {
    const y = top + i * fila;
    svg += texto(left - 10, y + 18, `${r.posicion}. ${r.equipo}`, 'font-size="13" text-anchor="end"');
    svg += `<rect x="${left}" y="${y + 5}" width="${(X(r.indice) - left).toFixed(1)}" height="${fila - 9}" fill="${COLOR_CATEGORIA[r.categoria]}"/>`;
    svg += texto((X(r.indice) + 6).toFixed(1), y + 18, r.indice.toFixed(1), 'font-size="12"');
  });
  // Leyenda
  let lx = left;
  for (const c of ['muy_bueno', 'bueno', 'promedio', 'malo', 'muy_malo']) {
    svg += `<rect x="${lx}" y="50" width="14" height="14" fill="${COLOR_CATEGORIA[c]}"/>`;
    svg += texto(lx + 20, 62, NOMBRES_CATEGORIA[c], 'font-size="13"');
    lx += 130;
  }
  svg += texto((left + right) / 2, H - 18, 'Índice de calidad (0 a 100)', 'font-size="13" text-anchor="middle"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="white"/>
${texto(20, 30, 'Índice difuso por equipo, en el orden de la tabla de posiciones', 'font-size="18" font-weight="bold"')}
${svg}</svg>`;
}

async function main() {
  const ruta = process.argv[2] ?? 'data/tabla_2026_final.csv';
  const resultados = clasificarTabla(await leerTabla(ruta));
  await mkdir('figuras', { recursive: true });
  await writeFile('figuras/funciones_pertenencia.svg', figuraPertenencia());
  await writeFile('figuras/superficie.svg', figuraSuperficie(resultados));
  await writeFile('figuras/indice_equipos.svg', figuraIndices(resultados));
  console.log('Figuras escritas en figuras/');
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
