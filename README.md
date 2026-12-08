# nrl-difuso

Sistema de inferencia difusa tipo Mamdani [1], [2] que clasifica el rendimiento de los equipos de la National Rugby League (NRL) como **muy bueno, bueno, promedio, malo o muy malo** a partir de la tabla de posiciones de cada semana.

Proyecto de la materia Lógica Difusa · Oscar Figueroa Soto · Instituto Tecnológico de Tijuana.

## Requisitos

- Node.js 18.3 o superior. No usa dependencias externas.

## Uso rápido

```bash
npm start                       # clasifica la tabla final de 2026 con detalle
npm test                        # corre las pruebas (node:test)
npm run figuras                 # genera las figuras SVG en figuras/

node src/cli.js data/tabla_2026_final.csv            # tabla de resultados
node src/cli.js data/tabla_2026_final.csv --json     # resultados en JSON
node src/cli.js --equipo 70 7                        # un equipo: PV = 70 %, DPP = +7
```

Ejemplo de salida:

```
Pos  Equipo        PV (%)    DPP  Índice  Categoría
  1  Panthers        75.0  +14.0    91.7  Muy bueno
  ...
 17  Dragons         20.8  -13.5     8.3  Muy malo
```

## Datos de entrada

Un CSV con encabezado y una fila por equipo, tal como aparece en la tabla de NRL.com. Las líneas que empiezan con `#` se ignoran.

| Columna | Obligatoria | Descripción |
| --- | --- | --- |
| `posicion` | no | Lugar en la tabla |
| `equipo` | sí | Nombre del equipo |
| `jugados` | sí | Partidos jugados (PJ) |
| `ganados` | sí | Partidos ganados (G) |
| `empatados` | sí | Partidos empatados (E) |
| `perdidos`, `byes` | no | Solo informativas |
| `favor` | sí | Puntos a favor (PF) |
| `contra` | sí | Puntos en contra (PC) |

Para clasificar otra semana basta con capturar la tabla de esa ronda en un CSV nuevo.

## El sistema difuso

**Entradas**

- Porcentaje de victorias: PV = (G + 0.5·E) / PJ × 100, universo [0, 100].
- Diferencia de puntos por partido: DPP = (PF − PC) / PJ, universo [−20, 20]; los valores fuera de ese rango se acotan.

No se usan los puntos de competición porque cada *bye* suma 2 puntos sin jugar.

**Funciones de pertenencia** (`src/sistema.js`)

| Variable | Conjuntos (parámetros) |
| --- | --- |
| PV | Bajo trapecio (0, 0, 25, 50) · Medio triángulo (25, 50, 75) · Alto trapecio (50, 75, 100, 100) |
| DPP | Negativa trapecio (−20, −20, −10, 0) · Neutra triángulo (−10, 0, 10) · Positiva trapecio (0, 10, 20, 20) |
| Calidad | Muy malo (0, 0, 25) · Malo (0, 25, 50) · Promedio (25, 50, 75) · Bueno (50, 75, 100) · Muy bueno (75, 100, 100) |

**Base de reglas** (filas: PV; columnas: DPP)

| PV \ DPP | Negativa | Neutra | Positiva |
| --- | --- | --- | --- |
| Alto | Promedio | Bueno | Muy bueno |
| Medio | Malo | Promedio | Bueno |
| Bajo | Muy malo | Malo | Promedio |

**Inferencia** (`src/fis.js`): operador Y con el mínimo, implicación por recorte, agregación con el máximo y defuzzificación por centroide sobre el universo discretizado con paso de 0.1. La etiqueta final es la categoría con mayor pertenencia en el valor del centroide.

## Estructura

```
src/
  membership.js   funciones triangular y trapezoidal
  fis.js          motor Mamdani genérico (clase SistemaMamdani)
  sistema.js      variables, conjuntos y reglas del problema
  tabla.js        lectura del CSV y cálculo de PV y DPP
  clasificar.js   clasificación de una tabla completa
  cli.js          interfaz de línea de comandos
  figuras.js      figuras SVG para el reporte
data/
  tabla_2026_final.csv
test/
  membership.test.js
  sistema.test.js
figuras/          figuras generadas
```

El motor de `fis.js` no depende del problema: puede recibir otras variables y reglas.

```js
import { crearSistema } from './src/sistema.js';
const r = crearSistema().evaluar({ pv: 70, dpp: 7 });
console.log(r.valor.toFixed(1), r.etiqueta); // 72.6 bueno
```

## Referencias

[1] L. A. Zadeh, "Fuzzy sets," *Inf. Control*, vol. 8, núm. 3, pp. 338–353, jun. 1965, doi: 10.1016/S0019-9958(65)90241-X.

[2] E. H. Mamdani y S. Assilian, "An experiment in linguistic synthesis with a fuzzy logic controller," *Int. J. Man-Mach. Stud.*, vol. 7, núm. 1, pp. 1–13, ene. 1975, doi: 10.1016/S0020-7373(75)80002-2.

[3] C. T. Woods, W. Sinclair y S. Robertson, "Explaining match outcome and ladder position in the National Rugby League using team performance indicators," *J. Sci. Med. Sport*, vol. 20, núm. 12, pp. 1107–1111, dic. 2017, doi: 10.1016/j.jsams.2017.04.005.
