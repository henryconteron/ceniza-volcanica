/* Comparaciones con erupciones ecuatorianas publicadas (Metodología, sección 9).
   Uso: node tests/validacion.js [ruta a los espesores de Pululahua]

   Los espesores de Pululahua (Volentik et al., 2010) vienen en el repositorio
   github.com/robertoon/umbrella_cloud_model (Constantinescu et al., 2021), que no
   declara licencia, así que no se copian aquí. Para repetir esa parte, pasa un JSON
   con filas [nombre, norte UTM, este UTM, distancia km, espesor cm] (zona 17,
   norte con falso norte de 10 000 km), sacado de pululagua2450bp_tephra.xlsx. */
"use strict";
var path = require("path"), fs = require("fs");
var T = require(path.join(__dirname, "../js/tephra.js"));
var MO = require(path.join(__dirname, "../js/modelo.js"));
var G = require(path.join(__dirname, "../js/geo.js"));

// ---------------------------------------------------------------- Reventador, 3 de noviembre de 2002 (Hall et al., 2004)
(function () {
  var rev = { lon: -77.656, lat: -0.077, zv: 3562 };            // GVP
  var quito = { lon: -78.501997, lat: -0.213042 };               // Natural Earth
  var q = G.Proyeccion(rev.lon, rev.lat).aKm(quito.lon, quito.lat);
  console.log("Reventador 2002. Quito a " + Math.hypot(q[0], q[1]).toFixed(1) + " km. Observado en Quito: 1 a 5 mm.");
  var viento = [{ z: 0, v: 10, dir: 247.5 }, { z: 16000, v: 10, dir: 247.5 }, { z: 16500, v: 10, dir: 90 }, { z: 25000, v: 10, dir: 90 }];
  var mastin = MO.masaMastin((17000 - rev.zv) / 1000, 45 * 60);
  [[3e11, "0.3 km³ a 1000 kg/m³"], [mastin, "Mastin, 45 min"]].forEach(function (mm) {
    [[1, 2], [2, 2], [3, 1.5]].forEach(function (g) {
      [100, 1000, 5000].forEach(function (K) {
        var p = { zv: rev.zv, H: 17000, alfa: 3, beta: 2, M: mm[0], phiMin: -6, phiMax: 10, phiMed: g[0], phiSig: g[1], C: 0.04, K: K, FTT: 3600,
                  rhoLit: 2600, rhoPum: 1000, nCol: 40, nPart: 48 };
        var c = T.carga(T.preparar(p, viento), q[1] * 1000, q[0] * 1000, 2850);
        console.log("  masa " + mm[0].toExponential(2) + " (" + mm[1] + "), mediana " + g[0] + " φ, σ " + g[1] + " φ, K " + K + ": " + c.toFixed(2) + " mm");
      });
    });
  });
})();

// ---------------------------------------------------------------- Tungurahua, 16 y 17 de agosto de 2006 (Eychenne et al., 2022, tabla 2)
(function () {
  var L = require(path.join(__dirname, "../js/lectura.js")), U = require(path.join(__dirname, "../js/utm.js"));
  var app = fs.readFileSync(path.join(__dirname, "../js/app.js"), "utf8");
  var texto = new Function(app.match(/var TUNGURAHUA_2006 = [\s\S]*?";\n/)[0] + "return TUNGURAHUA_2006;")();
  var vent = G.Proyeccion(-78.442, -1.467);
  var pts = L.medidas(texto).medidas.map(function (d) {
    var g = U.aGeo(d.a, d.b, 17, true), q = vent.aKm(g[1], g[0]);
    return { n: q[1] * 1000, e: q[0] * 1000, z: 3000, obs: d.medida };
  });
  var base = { zv: 5023, H: 22000, alfa: 3, beta: 2, M: 5e10, phiMin: -6, phiMax: 10, phiMed: 1, phiSig: 2, C: 0.04, K: 1000, FTT: 3600, rhoLit: 2600, rhoPum: 1000, nCol: 50, nPart: 50 };
  console.log("\nTungurahua 2006: " + pts.length + " cargas medidas, columna fija en 22 km sobre el mar. Masa publicada: unos 2 × 10¹⁰ kg.");
  [[2, "chi2"], [3, "chi2"], [4, "chi2"], [3, "log"]].forEach(function (c) {
    var r = MO.ajustar(Object.assign({}, base, { phiSig: c[0] }), [{ z: 0, v: 15, dir: 270 }, { z: 25000, v: 15, dir: 270 }], pts, ["M", "K", "phiMed", "vFactor", "dDir"], c[1], { reinicios: 4, maxIt: 600 });
    console.log("  σ " + c[0] + " φ (" + c[1] + "): M " + r.p.M.toExponential(2) + " kg, K " + r.p.K.toFixed(0) + " m²/s, mediana " + r.p.phiMed.toFixed(2) + " φ, viento " +
      r.perfil[0].v.toFixed(1) + " m/s hacia " + r.perfil[0].dir.toFixed(0) + "°; error típico × " + Math.pow(10, r.medidas.rmsLog).toFixed(2) + ", R² " + r.medidas.r2.toFixed(2));
  });
})();

// ---------------------------------------------------------------- Pululahua, 2450 AP (Volentik et al., 2010)
(function () {
  var f = process.argv[2];
  if (!f || !fs.existsSync(f)) { console.log("\nPululahua: sin archivo de espesores, se omite."); return; }
  var d = JSON.parse(fs.readFileSync(f, "utf8")), V = { n: 10005500, e: 780000 };   // centro de emisión supuesto de la tabla
  var pts = d.map(function (r) { return { n: r[1] - V.n, e: r[2] - V.e, z: 2500, obs: r[4] / 100 * 1000 }; });
  console.log("\nPululahua: " + pts.length + " puntos, depósito de 1000 kg/m³.");
  var base = { zv: 3356, H: 25000, alfa: 2, beta: 2, M: 2.5e11, phiMin: -6, phiMax: 10, phiMed: 0.8, phiSig: 2.3, C: 0.04, K: 5000, FTT: 2000,
               rhoLit: 2600, rhoPum: 1000, nCol: 40, nPart: 40 };
  var w = [{ z: 0, v: 2, dir: 225 }, { z: 30000, v: 2, dir: 225 }];
  function linea(etq, r) {
    console.log("  " + etq + ": M " + r.p.M.toExponential(2) + " kg, H " + (r.p.H / 1000).toFixed(1) + " km, K " + r.p.K.toFixed(0) + " m²/s, mediana " +
      r.p.phiMed.toFixed(2) + " φ, σ " + r.p.phiSig.toFixed(2) + " φ; error típico × " + Math.pow(10, r.medidas.rmsLog).toFixed(2) + ", R² " + r.medidas.r2.toFixed(2));
  }
  ["log", "chi2"].forEach(function (cr) {
    linea("libres M, H, K, mediana y σ (" + cr + ")", MO.ajustar(base, w, pts, ["M", "H", "K", "phiMed", "phiSig"], cr, { reinicios: 3, maxIt: 500 }));
    linea("H fija en 25 km (" + cr + ")", MO.ajustar(base, w, pts, ["M", "K", "phiMed", "phiSig"], cr, { reinicios: 4, maxIt: 500 }));
  });
  [15000, 20000, 30000, 35000].forEach(function (H) {
    linea("H fija en " + H / 1000 + " km (log)", MO.ajustar(Object.assign({}, base, { H: H }), w, pts, ["M", "K", "phiMed", "phiSig"], "log", { reinicios: 3, maxIt: 400 }));
  });
})();
