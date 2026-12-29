/* Escalas de color por clases, iguales en el mapa, la leyenda y la figura. */
(function (root) {
  "use strict";
  // Espesor (mm): de amarillo pálido a café oscuro.
  var ESPESOR = { niveles: [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000],
    colores: [[255, 250, 214], [254, 237, 170], [254, 217, 118], [254, 178, 76], [253, 141, 60], [240, 101, 46],
              [214, 64, 33], [171, 38, 26], [125, 22, 18], [84, 14, 12], [50, 8, 8]] };
  // Probabilidad: de celeste a morado.
  var PROB = { niveles: [0.05, 0.1, 0.25, 0.5, 0.75, 0.9],
    colores: [[222, 235, 247], [178, 207, 232], [120, 165, 214], [93, 112, 190], [110, 64, 160], [84, 20, 110]] };

  function clase(esc, v) {
    if (!(v >= esc.niveles[0])) return -1;
    for (var k = esc.niveles.length - 1; k >= 0; k--) if (v >= esc.niveles[k]) return k;
    return -1;
  }
  function etiqueta(v, unidad) {
    if (unidad === "kg/m²") return String(+v.toPrecision(12)) + " kg/m²";
    var s = v >= 1 ? String(+v.toFixed(0)) : String(+v.toPrecision(2));
    if (unidad === "%") return String(Math.round(v * 100)) + " %";
    if (unidad === "mm" && v >= 10) return (v / 10 >= 1 ? String(+(v / 10).toFixed(1)) : s) + " cm";
    return s + " " + unidad;
  }
  var api = { ESPESOR: ESPESOR, PROB: PROB, clase: clase, etiqueta: etiqueta,
    rgb: function (c) { return "rgb(" + c.join(",") + ")"; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.COLORES = api;
})(this);
