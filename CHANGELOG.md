# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

## 2026-12-21

- **Las medidas y los sitios pegados con coma decimal se leían mal sin avisar: `-0.510; -78.567; 2,5` entraba como 2 cm.** Si ajustaste una erupción con datos así, repite el ajuste.
- Los avisos dicen qué líneas no se entendieron.
- Usa `geo-nucleo` 0.2.0 para lo común con las otras herramientas.
- Si el perfil de viento empieza sobre el centro de emisión, se usa el primer dato hacia abajo. **Cambia el resultado solo en ese caso.**
- Leaflet incluido en el repositorio.
- Vista en celular sin desbordes.
- Política de seguridad de contenido en la página y pruebas automáticas en cada cambio.
