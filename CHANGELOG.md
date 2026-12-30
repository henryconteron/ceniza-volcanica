# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

## Sin publicar

- Después de un ajuste, la página dice entre qué valores puede estar la masa y si los sitios alcanzan para fijarla. Cuenta con que la altura de la columna puede errar 20 %. Con los 7 sitios cercanos de Tungurahua avisa que no alcanzan; con los 22, de 0.6 a 14 × 10¹⁰ kg. El margen toca la masa publicada en los 33 casos probados con tres depósitos. La masa del ajuste no cambia.
- Avisa cuando la columna es tan alta que pudo abrir una nube paraguas, que este modelo no tiene.
- **El ajuste a datos de campo prueba más comienzos.** Con depósitos finos, o con un viento de partida lejos del real, podía terminar con la pluma hacia otro lado y la masa en su límite de 10¹⁴ kg. Con las 118 cargas de Shinmoedake 2011 pasaba de verdad. Los ajustes que ya estaban bien no cambian. Tarda más o menos el doble.
- Tungurahua 2006, 3 φ y criterio en logaritmo: el ajuste nuevo encuentra una solución algo mejor, 2.0 × 10¹⁰ kg en vez de 1.4, igual a la masa publicada. El ejemplo de la página no cambia.
- Comprobado con medidas escondidas: Tungurahua 2006 (22 cargas), Cerro Negro 1992 (73) y Shinmoedake 2011 (118). El error y sus límites están en Cómo se calcula.

## 2026-12-29

- La página abre sin conexión después de la primera visita y se puede instalar en el celular o en el computador.
- **Con 30 o 75 pasos, la parte más alta de la columna se calculaba mal.** En columnas normales la carga cambia hasta un 4 %. Con la masa concentrada arriba (β menor que 1) el cambio puede ser de varias veces. Con 50 pasos, el valor inicial, y con 100, los resultados son los mismos.
- **El mapa ya no deja fuera la ceniza que cae lejos del volcán y separada del cráter.** Antes el recuadro podía terminar antes de ese depósito.
- **El ejemplo de Tungurahua 2006 cambia de valores.** Ahora sale de ajustar el modelo a las 22 cargas medidas en el campo que publican Eychenne et al. (2022) y trae esas medidas para que las compares. Con los valores supuestos de antes, el modelo se apartaba de lo medido unas 40 veces en error típico; ahora, 1.3 veces, y la masa (2 × 10¹⁰ kg) coincide con la publicada por Eychenne et al. (2013).
- **El ajuste con el giro del viento libre ya no se queda en un mínimo falso.** Con esos mismos datos podía terminar con la pluma al otro lado del volcán y diez veces más masa.
- **«Masa que cae dentro del mapa» se integra de forma exacta.** Con la malla gruesa podía pasar de 100 %.
- Al cambiar un dato se retiran el mapa, las estadísticas y el ajuste anteriores. Ya no se puede copiar ni descargar un resultado de otro escenario.
- Los sitios que agregas se conservan al cambiar de volcán o abrir un caso publicado.
- Las medidas ambiguas se rechazan con el número de línea. Escribe 1200 o 1,2 en vez de 1.200. Las filas repetidas y las que quedan a más de 300 km se avisan.
- Los datos sintéticos quedan marcados y no cuentan como medidas de campo.
- El ajuste pasa al escenario sin redondear. Si solo se ajusta la altura, la masa no cambia.
- Al abrir un enlace, tu escenario y tus medidas quedan intactos. Los cambios se guardan solo en esa pestaña.
- Los CSV protegen los nombres que una hoja de cálculo leería como fórmula.
- Corregidas la unidad de C, el origen de los cortes de velocidad de caída y la masa del ajuste de Pululahua en Cómo se calcula.
- Cada ficha recuerda que es una simulación y que el pronóstico oficial lo da el IG-EPN.
- Se incorpora `geo-nucleo` 0.3.0. **Algunas medidas antes rechazadas pueden entrar en el ajuste.** Revisa el recuento y los números de línea cuando haya comas decimales y signos tipográficos o exponentes en columnas separadas por espacios.

## 2026-12-25

- Inicio con seis fichas (el volcán, la erupción, el viento, la ceniza, tu sitio y lo medido), cada una con un dibujo que sale del cálculo. Las secciones completas siguen el mismo orden y color.
- Informe con lo que haya, incluso un solo dato, en PDF o texto. Dice qué valores quedaron de partida y que no es un pronóstico oficial.
- **La página ya no abre con la erupción del Reventador de 2002.** Abre con un escenario de partida: columna de 10 km sobre el mar, una hora y viento de 10 m/s hacia el oeste. Los casos publicados se abren aparte.
- El mapa y su fondo se cargan al abrir La ceniza: hasta entonces no se pide nada a otros sitios.
- **Corregido:** el recuadro del cálculo se quedaba corto, porque se medía con cada parcela de ceniza por separado y no con la suma de todas. El área y el alcance de 1 mm salían de menos: en el ejemplo del Reventador, 8800 km² y 160 km en lugar de 16 100 km² y 235 km. El espesor en cada lugar estaba bien.
- Los enlaces, los escenarios guardados y las direcciones anteriores siguen abriendo.

## 2026-12-21

- **Las medidas y los sitios pegados con coma decimal se leían mal sin avisar: `-0.510; -78.567; 2,5` entraba como 2 cm.** Si ajustaste una erupción con datos así, repite el ajuste.
- Los avisos dicen qué líneas no se entendieron.
- Usa `geo-nucleo` 0.2.0 para lo común con las otras herramientas.
- Si el perfil de viento empieza sobre el centro de emisión, se usa el primer dato hacia abajo. **Cambia el resultado solo en ese caso.**
- Leaflet incluido en el repositorio.
- Vista en celular sin desbordes.
- Política de seguridad de contenido en la página y pruebas automáticas en cada cambio.
