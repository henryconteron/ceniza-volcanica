# Caída de ceniza volcánica

Herramienta web que estima cuánta ceniza cae en cada sitio a partir de la altura de la columna eruptiva, la masa emitida, el tamaño de grano y el viento, con un modelo de advección y difusión tipo Tephra2. Da el mapa de espesores con isopacas, la ceniza en poblados, la incertidumbre por Monte Carlo y el ajuste a datos de campo.

Página: https://henryconteron.github.io/ceniza-volcanica/

**No es un pronóstico oficial.** Es un modelo académico. En Ecuador, el pronóstico y el monitoreo oficiales de caída de ceniza son del [IG-EPN](https://www.igepn.edu.ec/).

## Fichas e informe

El inicio tiene seis fichas: el volcán, la erupción, el viento, la ceniza, tu sitio y lo medido. Cada una hace una pregunta y responde al momento, con un dibujo que sale del cálculo. El escenario empieza con valores redondos de partida; el informe dice cuáles no cambiaste. **Más detalle** abre la misma parte en las secciones completas, que siguen el mismo orden y colores, y **Menos detalle** regresa.

El informe se arma con lo que haya, incluso un solo dato, y sale en PDF o como texto. El enlace incluye el escenario, los nombres y las coordenadas de los lugares y las opciones del ajuste. Quedan fuera la cabecera del estudio, las notas, las filas de medidas y los resultados del ajuste. Los valores ya aplicados forman parte del escenario. Al abrir un enlace, sus cambios se guardan en la sesión de esa pestaña y el estudio local se conserva.

## Qué hace

- Carga (kg/m²) y espesor de tefra con el modelo de Suzuki (1983) en la forma de Tephra2 (Bonadonna et al., 2005; Connor y Connor, 2006): columna con liberación de masa en forma de distribución beta, tamaño de grano normal en φ, velocidad de caída según el número de Reynolds, viento que cambia con la altura y difusión lineal o de ley de potencia.
- La masa se da directamente, como volumen del depósito o como duración de la fase sostenida con la relación de Mastin et al. (2009).
- Perfil de viento escrito a mano o traído del modelo GFS a través de Open-Meteo.
- Mapa con isopacas, distribución de tamaños en cualquier punto, ceniza en poblados (Natural Earth) o en sitios propios.
- Incertidumbre: Monte Carlo en los sitios (percentiles y probabilidad de superar un espesor) y mapa de probabilidad.
- Ajuste a datos de campo (latitud y longitud o UTM; espesor o carga) con Nelder-Mead, como la versión de inversión de Tephra2. Dice entre qué valores puede estar la masa y si los sitios alcanzan para fijarla.
- Figura en SVG o PNG, isopacas en GeoJSON, malla y sitios en CSV, y enlace para compartir el escenario.
- Volcanes del Ecuador continental del Global Volcanism Program y ejemplos de Reventador 2002, Tungurahua 2006 y Pululahua.

**Cómo se calcula** tiene todas las ecuaciones, la verificación, la comparación con erupciones reales y las referencias con DOI.

## Verificación

```
node tests/pruebas.js
```

Las pruebas incluyen

- En modo de referencia, la carga en 366 puntos de 6 escenarios comparada con el programa Tephra2 original compilado desde su fuente: diferencia relativa máxima de 8 × 10⁻⁹, y el reparto por tamaño de grano también coincide. La página evalúa el último nivel de la beta en 0,999 aun cuando la suma en coma flotante quede por debajo de 1. Esto cambia, entre otros, el caso de Colima a 75 pasos. Los valores de referencia están en `tests/referencias.json`; `tests/generar_referencias.js` dice cómo regenerarlos.
- Conservación de la masa, simetría sin viento, linealidad, fórmulas de velocidad terminal, interpolación del viento, isolíneas, relación de Mastin, Monte Carlo, ajuste a datos sintéticos, UTM comparado con PROJ y lectura del viento de Open-Meteo.

```
node tests/validacion.js
```

repite las comparaciones con Reventador 2002 (Hall et al., 2004) y con las 22 cargas medidas de Tungurahua 2006 (Eychenne et al., 2022), y, si se le pasan los datos de campo, con Pululahua (Volentik et al., 2010), Cerro Negro 1992 y Shinmoedake 2011 (White et al., 2017). También mide el error en sitios que no entraron en el ajuste. Tarda varios minutos. Necesitan Node 18 o más nuevo.

## Archivos

```
index.html               página
js/tephra.js             modelo de caída de tefra
js/modelo.js             malla, isolíneas, Monte Carlo, ajuste y Mastin
js/app.js                interfaz y mapa
js/fichas.js             preguntas, dibujos e informe
js/marco.js              inicio, fichas e informe: piezas comunes con mis otras herramientas
js/trabajador.js         cálculos largos fuera de la página
js/geo.js, js/utm.js     proyección local y UTM
js/meteo.js              viento de Open-Meteo
js/graficos.js           gráficos SVG
js/figura.js             figura para descargar
js/colores.js            escalas de color
js/metodologia.js        metodología
data/volcanes.json       volcanes del Ecuador continental (GVP)
data/poblados.json       poblados del Ecuador (Natural Earth)
vendor/katex/            KaTeX para las ecuaciones (MIT)
vendor/nucleo/           geo-nucleo, funciones comunes con mis otras herramientas (MIT; no se edita aquí)
tests/                   pruebas y validación
vendor/letras/           Fredoka y Nunito Sans (SIL OFL 1.1)
```

## Datos y licencias

- Código bajo licencia [MIT](LICENSE). Escrito desde las ecuaciones publicadas; no contiene código de Tephra2 (GPL-3), que solo se usó para generar los valores de referencia de las pruebas.
- `data/volcanes.json`: Global Volcanism Program, Volcanoes of the World 4.9.0, Smithsonian Institution.
- `data/poblados.json`: Natural Earth, de dominio público.
- Cargas medidas de Tungurahua 2006, en el ejemplo: Eychenne et al. (2022), tabla 2, CC BY 4.0.
- Viento y cotas a pedido: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), modelo GFS de la NOAA y Copernicus GLO-90. Búsqueda de lugares: Nominatim, datos de OpenStreetMap (ODbL).
- Mapas base de OpenTopoMap, OpenStreetMap y Esri, con sus atribuciones. Leaflet (BSD-2) va incluido en `vendor/leaflet`.
- Las letras Fredoka y Nunito Sans van en `vendor/letras/` con su licencia SIL OFL 1.1.

## Límites

Viento igual en todo el mapa y constante durante la erupción, columna vertical (sin pluma doblada ni nube paraguas), sin agregación de ceniza fina y terreno plano a una cota fija para el mapa. Es un modelo de primer orden con fines académicos.

## Sin conexión

Abre [la página](https://henryconteron.github.io/ceniza-volcanica/) una vez con internet. Después abre también sin conexión, y el navegador ofrece instalarla («Agregar a pantalla de inicio» en el celular). El fondo del mapa, la búsqueda de lugares, la elevación y el viento del pronóstico sí necesitan internet.

`sw.js` guarda la copia. La lista de archivos y la versión las escribe `node tests/version.cjs --poner`: córrelo después de cambiar cualquier archivo de la página. `node tests/sinconexion.cjs` comprueba que la copia está completa, que no mezcla versiones y que no toca las de otras páginas del mismo dominio.

## Citar y cambios

Los datos para citar están en [CITATION.cff](CITATION.cff) (GitHub los muestra en «Cite this repository») y los cambios, en [CHANGELOG.md](CHANGELOG.md). Cada cambio corre las pruebas de cálculo y `node tests/pagina.mjs`, que abre la página en Chrome y recorre pestañas, fichas e informe. Los `.js` y `.css` se piden con `?v=` y una huella de su contenido: después de cambiarlos, `node tests/version.cjs --poner` (necesita Node 22, sin instalar nada más).

Para avisar de un error o proponer un cambio, mira [CONTRIBUTING.md](CONTRIBUTING.md).
