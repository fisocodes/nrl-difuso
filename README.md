# nrl-difuso

Sistema de inferencia difusa tipo Mamdani [1], [2] que clasifica a los equipos de la National Rugby League (NRL) como **muy bueno, bueno, promedio, malo o muy malo** a partir de la tabla de posiciones de cada semana.

Proyecto de la materia Lógica Difusa · Oscar Figueroa Soto · Instituto Tecnológico de Tijuana.

## Uso

Requiere Node.js 22 o superior.

```bash
npm install
npm start                               # clasifica la tabla final de 2026
node src/index.js data/otra_tabla.csv   # clasifica otra semana
node src/index.js --equipo 70 7         # un equipo: PV = 70 %, DPP = +7
npm test                                # pruebas con node:test
```

## Archivos

| Archivo | Contenido |
| --- | --- |
| `src/sistema.js` | Conjuntos difusos ([es6-fuzz](https://github.com/sebs/es6-fuzz)), 9 reglas y centroide |
| `src/index.js` | Lee el CSV ([csv-parse](https://csv.js.org/parse/)), calcula PV y DPP, imprime la tabla y la correlación de Spearman ([simple-statistics](https://simple-statistics.github.io/)) |
| `test/sistema.test.js` | Pruebas |
| `data/tabla_2026_final.csv` | Tabla de la NRL 2026 al cierre de la temporada regular |
| `figuras/` | Figuras del reporte |

El CSV necesita las columnas `posicion, equipo, jugados, ganados, empatados, favor, contra`.

## El sistema

- **Entradas:** porcentaje de victorias PV = (G + 0.5·E) / PJ × 100 y diferencia de puntos por partido DPP = (PF − PC) / PJ, acotada a [−20, 20]. No se usan los puntos de la tabla porque cada *bye* suma 2 puntos sin jugar.
- **Conjuntos:** PV bajo (0, 0, 25, 50), medio (25, 50, 75), alto (50, 75, 100, 100); DPP negativa (−20, −20, −10, 0), neutra (−10, 0, 10), positiva (0, 10, 20, 20); salida con cinco triángulos centrados en 0, 25, 50, 75 y 100.
- **Inferencia:** Y = mínimo, agregación = máximo y centroide sobre [0, 100] con paso de 0.1.

| PV \ DPP | Negativa | Neutra | Positiva |
| --- | --- | --- | --- |
| Alto | Promedio | Bueno | Muy bueno |
| Medio | Malo | Promedio | Bueno |
| Bajo | Muy malo | Malo | Promedio |

## Referencias

[1] L. A. Zadeh, "Fuzzy sets," *Inf. Control*, vol. 8, núm. 3, pp. 338–353, jun. 1965, doi: 10.1016/S0019-9958(65)90241-X.

[2] E. H. Mamdani y S. Assilian, "An experiment in linguistic synthesis with a fuzzy logic controller," *Int. J. Man-Mach. Stud.*, vol. 7, núm. 1, pp. 1–13, ene. 1975, doi: 10.1016/S0020-7373(75)80002-2.
