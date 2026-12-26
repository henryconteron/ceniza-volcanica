# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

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
