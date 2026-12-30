/* Pruebas de la herramienta de caída de ceniza. Uso: node tests/pruebas.js */
"use strict";
var path = require("path");
var T = require(path.join(__dirname, "../js/tephra.js"));
var MO = require(path.join(__dirname, "../js/modelo.js"));
var U = require(path.join(__dirname, "../js/utm.js"));
var ME = require(path.join(__dirname, "../js/meteo.js"));
var REF = require(path.join(__dirname, "referencias.json"));

var total = 0, fallas = 0;
function ok(cond, msg) { total++; if (!cond) { fallas++; console.log("FALLA: " + msg); } }
function cerca(a, b, tol, msg) { ok(Math.abs(a - b) <= tol, msg + " (" + a + " vs " + b + ")"); }
function rel(a, b, tol, msg) { ok(Math.abs(a - b) <= tol * Math.abs(b), msg + " (" + a + " vs " + b + ")"); }

// ---------------------------------------------------------------- 1. Tephra2 original
var resumen1 = [];
REF.escenarios.forEach(function (e) {
  var Tab = T.preparar(e.p, e.viento, true), cmax = 0, maxr = 0, maxp = 0;
  e.puntos.forEach(function (q) { cmax = Math.max(cmax, q.carga); });
  e.puntos.forEach(function (q, k) {
    var por = new Array(e.p.nPart).fill(0), c = T.carga(Tab, q.n, q.e, q.z, por);
    if (q.carga > 1e-6 * cmax) {
      var r = Math.abs(c - q.carga) / q.carga; maxr = Math.max(maxr, r);
      ok(r < 1e-7, e.nombre + ", punto " + k + ": carga " + c + " vs Tephra2 " + q.carga);
      por.forEach(function (v, i) { var d = Math.abs(100 * v / c - q.porcentajes[i]); maxp = Math.max(maxp, d); });
    } else ok(Math.abs(c - q.carga) <= 1e-9 * cmax, e.nombre + ", punto lejano " + k);
  });
  ok(maxp < 1e-5, e.nombre + ": porcentajes por tamaño (" + maxp + ")");
  resumen1.push(e.nombre + ": " + e.puntos.length + " puntos, diferencia relativa máxima " + maxr.toExponential(1));
});

// ---------------------------------------------------------------- 2. Cálculo rápido = cálculo directo
(function () {
  var e = REF.escenarios[1], Tab = T.preparar(e.p, e.viento), P = T.precomputar(Tab, 2800), m = 0;
  for (var k = 0; k < 300; k++) {
    var x = (k * 7919 % 1000 - 500) * 160, y = (k * 104729 % 1000 - 500) * 160;
    var a = T.carga(Tab, x, y, 2800), b = T.cargaRapida(P, x, y);
    if (a > 1e-200) m = Math.max(m, Math.abs(a - b) / a);
  }
  ok(m < 1e-12, "carga rápida igual a la directa (" + m + ")");
})();

// ---------------------------------------------------------------- 2b. El recuadro automático contiene todo lo que supera el corte
(function () {
  [["Tungurahua 2006", { zv: 5023, H: 22000, M: 5e10, phiMed: 1, phiSig: 2, K: 1000, FTT: 3600, alfa: 3, beta: 2 }, [{ z: 0, v: 15, dir: 270 }, { z: 25000, v: 15, dir: 270 }], 2600, 2e5],
   ["Pululahua", { zv: 3356, H: 25000, M: 1.8e11, phiMed: -1.3, phiSig: 1.8, K: 1e5, FTT: 2000, alfa: 2, beta: 2 }, [{ z: 0, v: 2, dir: 225 }, { z: 30000, v: 2, dir: 225 }], 2500, 1e5]].forEach(function (c) {
    var p = Object.assign({ phiMin: -6, phiMax: 10, C: 0.04, rhoLit: 2600, rhoPum: 1000, nCol: 30, nPart: 30 }, c[1]), Tab = T.preparar(p, c[2]);
    function area(lim, n) { var m = MO.malla(Tab, lim, n, n, c[3]), k = 0, b = 0; m.v.forEach(function (v, i) { var x = i % n, y = Math.floor(i / n); if (v >= 1) k++; if (!x || !y || x === n - 1 || y === n - 1) b = Math.max(b, v); }); return { a: k * m.de * m.dn / 1e6, borde: b }; }
    var todo = area({ nMin: -c[4], nMax: c[4], eMin: -c[4], eMax: c[4] }, 241);
    [1, 0.1].forEach(function (corte) {
      var r = area(MO.limitesAuto(Tab, c[3], corte, 750), 121);
      ok(r.borde <= corte * 1.02, c[0] + ": en el borde del recuadro la carga ya bajó de " + corte + " kg/m² (" + r.borde + ")");
      rel(r.a, todo.a, 0.02, c[0] + ": el área con 1 mm no depende del recuadro");
    });
  });
})();

// ---------------------------------------------------------------- 3. Normalización y conservación de la masa
(function () {
  var p = { zv: 3000, H: 12000, alfa: 2.5, beta: 1.5, M: 1e9, phiMin: -5, phiMax: 2, phiMed: -1, phiSig: 1.2, C: 0.04, K: 300, FTT: 1e6,
            rhoLit: 2600, rhoPum: 1000, nCol: 40, nPart: 40 };
  var Tab = T.preparar(p, [{ z: 0, v: 0, dir: 0 }, { z: 20000, v: 0, dir: 0 }]), s = 0;
  Tab.filas.forEach(function (f) { f.col.forEach(function (c) { s += c.m; }); });
  rel(s, p.M, 1e-12, "la suma de las parcelas es la masa total");
  var lim = MO.limitesAuto(Tab, 0, 1e-7);
  var m = MO.malla(Tab, lim, 301, 301, 0);
  rel(MO.masaEnMalla(m), p.M, 2e-3, "sin viento y con granos gruesos, toda la masa cae en la malla");
  // Con viento, la masa se conserva igual (el viento solo traslada).
  var Tab2 = T.preparar(p, [{ z: 0, v: 8, dir: 60 }, { z: 20000, v: 20, dir: 80 }]);
  var m2 = MO.malla(Tab2, MO.limitesAuto(Tab2, 0, 1e-7), 301, 301, 0);
  rel(MO.masaEnMalla(m2), p.M, 2e-3, "con viento la masa también se conserva");
  // Simetría sin viento (Tephra2 cambia una media nula por 0.001 m/s: la asimetría es mínima).
  var a = T.carga(Tab, 3000, 0, 0), b = T.carga(Tab, 0, 3000, 0), c = T.carga(Tab, -3000, 0, 0), d = T.carga(Tab, 0, -3000, 0);
  ok(Math.abs(a - b) <= 1e-12 * a && Math.max(a, b, c, d) / Math.min(a, b, c, d) < 1.02, "sin viento el depósito es simétrico (" + [a, b, c, d].join(", ") + ")");
  // El viento lleva el depósito a sotavento.
  ok(T.carga(Tab2, 20000 * Math.cos(Math.PI / 180 * 70), 20000 * Math.sin(Math.PI / 180 * 70), 0) > 10 * T.carga(Tab2, -20000 * Math.cos(Math.PI / 180 * 70), -20000 * Math.sin(Math.PI / 180 * 70), 0),
    "más ceniza a sotavento que a barlovento");
  // Linealidad en la masa.
  var p3 = Object.assign({}, p, { M: 3e9 }), Tab3 = T.preparar(p3, [{ z: 0, v: 8, dir: 60 }, { z: 20000, v: 20, dir: 80 }]);
  rel(T.carga(Tab3, 5000, 8000, 0), 3 * T.carga(Tab2, 5000, 8000, 0), 1e-12, "la carga es proporcional a la masa");
})();

// ---------------------------------------------------------------- 4. Velocidad terminal (Kunii y Levenspiel, 1969; Bonadonna et al., 1998)
(function () {
  var d = 1e-4, rho = 2500, v = T.velocidadTerminal(0, d, rho);
  rel(v.v, rho * 9.81 * d * d / (18 * 1.8325e-5), 1e-12, "régimen laminar: ley de Stokes");
  ok(v.regimen === "laminar" && v.re < 6, "partícula de 0.1 mm en régimen laminar (Re = " + v.re.toFixed(2) + ")");
  var vi = T.velocidadTerminal(0, 5e-4, 2500);
  ok(vi.regimen === "intermedio", "partícula de 0.5 mm en régimen intermedio (Re = " + vi.re.toFixed(0) + ")");
  rel(vi.v, 5e-4 * Math.pow(4 * 9.81 * 9.81 * 2500 * 2500 / (225 * 1.8325e-5 * 1.293), 1 / 3), 1e-12, "fórmula del régimen intermedio");
  var vt = T.velocidadTerminal(0, 0.016, 1000);
  ok(vt.regimen === "turbulento", "lapilli de 16 mm en régimen turbulento (Re = " + vt.re.toFixed(0) + ")");
  rel(vt.v, Math.sqrt(3.1 * 1000 * 9.81 * 0.016 / 1.293), 1e-12, "fórmula del régimen turbulento");
  rel(T.densidadAire(8200), 1.293 / Math.E, 1e-12, "densidad del aire con escala de 8.2 km");
  ok(T.velocidadTerminal(15000, 5e-4, 2500).v > vi.v, "en aire menos denso la partícula cae más rápido");
  cerca(T.densidadParticula(-3, 2600, 1000), 1000, 1e-9, "densidad de pómez para φ ≤ −1");
  cerca(T.densidadParticula(8, 2600, 1000), 2600, 1e-9, "densidad lítica para φ ≥ 7");
  cerca(T.densidadParticula(3, 2600, 1000), 1800, 1e-9, "densidad intermedia lineal en φ");
})();

// ---------------------------------------------------------------- 5. Viento
(function () {
  var W = T.vientoEnNiveles([{ z: 4000, v: 10, dir: 90 }, { z: 8000, v: 20, dir: 180 }], 2000, 10000, 4);
  cerca(W[0].v, 5, 1e-12, "por debajo del primer dato se interpola desde cero en 0 m (como Tephra2)");
  cerca(W[1].v, 10, 1e-12, "nivel que coincide con un dato");
  cerca(W[2].v, 15, 1e-12, "interpolación lineal de la rapidez");
  cerca(W[2].dir * 180 / Math.PI, 135, 1e-9, "interpolación lineal de la dirección");
  cerca(W[4].v, 20, 1e-12, "por encima del último dato se usa el último");
  var D = T.desenrollarDirecciones([{ z: 1000, v: 5, dir: 350 }, { z: 5000, v: 5, dir: 10 }, { z: 9000, v: 5, dir: 340 }]);
  ok(D[1].dir === 370 && D[2].dir === 340, "las direcciones se desenrollan por el camino corto (" + D.map(function (x) { return x.dir; }) + ")");
})();

// Un perfil que empieza por encima del centro de emisión no puede girar el viento ni frenarlo.
(function () {
  var base = { zv: 5000, H: 15000, M: 1e10, phiMin: -5, phiMax: 7, phiMed: 0, phiSig: 2, rhoLit: 2600, rhoPum: 1000, alfa: 3, beta: 1.5, K: 1000, FTT: 3600, C: 0.04, nCol: 50, nPart: 30 };
  function perfil(dir) { return T.extenderHaciaAbajo(T.desenrollarDirecciones([{ z: 10000, v: 20, dir: dir }, { z: 15000, v: 30, dir: dir }])); }
  var a = T.preparar(base, perfil(350)), b = T.preparar(base, perfil(-10));
  [[20000, 0], [0, 20000], [-20000, 0], [15000, -5000]].forEach(function (q) { cerca(T.carga(a, q[0], q[1], 2500), T.carga(b, q[0], q[1], 2500), 1e-9 * (1 + T.carga(a, q[0], q[1], 2500)), "350° y −10° dan la misma carga en " + q); });
  var W = T.vientoEnNiveles(perfil(350), 5000, 15000, 10);
  cerca(W[0].v, 20, 1e-12, "bajo el primer dato se mantiene la rapidez"); cerca(W[0].dir * 180 / Math.PI, 350, 1e-9, "y la dirección");
  var p0 = [{ z: 0, v: 3, dir: 90 }, { z: 9000, v: 9, dir: 90 }]; ok(T.extenderHaciaAbajo(p0) === p0, "un perfil que ya empieza a 0 m no cambia");
})();

// ---------------------------------------------------------------- 6. Isolíneas
(function () {
  var n = 101, v = new Float64Array(n * n);
  for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var x = (i - 50) / 10, y = (j - 50) / 10; v[j * n + i] = Math.exp(-(x * x + y * y) / 4); }
  var iso = MO.isolineas({ nx: n, ny: n, v: v }, [0.5]);
  var r0 = Math.sqrt(-4 * Math.log(0.5)) * 10, err = 0;
  iso[0].segmentos.forEach(function (s) { err = Math.max(err, Math.abs(Math.hypot(s[0] - 50, s[1] - 50) - r0), Math.abs(Math.hypot(s[2] - 50, s[3] - 50) - r0)); });
  ok(err < 0.05, "la isolínea de un campo gaussiano es un círculo del radio correcto (error " + err.toFixed(3) + " celdas)");
  var lineas = MO.unirSegmentos(iso[0].segmentos);
  ok(lineas.length === 1, "los segmentos se unen en una sola línea cerrada (" + lineas.length + ")");
  var l = lineas[0];
  ok(Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 1e-9, "la línea queda cerrada");
})();

// ---------------------------------------------------------------- 7. Mastin et al. (2009)
(function () {
  cerca(MO.alturaMastin(MO.caudalMastin(12.3)), 12.3, 1e-9, "altura y caudal son inversos");
  rel(MO.caudalMastin(2), 1, 1e-12, "H = 2 km corresponde a 1 m³/s de roca densa");
  rel(MO.masaMastin(2, 3600), 2500 * 3600, 1e-12, "masa = caudal × 2500 kg/m³ × duración");
})();

// ---------------------------------------------------------------- 8. Incertidumbre
(function () {
  var p = { zv: 4000, H: 15000, alfa: 3, beta: 2, M: 1e10, phiMin: -5, phiMax: 8, phiMed: 1, phiSig: 2, C: 0.04, K: 500, FTT: 3000,
            rhoLit: 2600, rhoPum: 1000, nCol: 20, nPart: 20 };
  var w = [{ z: 0, v: 10, dir: 270 }, { z: 20000, v: 20, dir: 270 }], sitios = [{ n: 0, e: -20000, z: 2500 }, { n: 5000, e: -60000, z: 2500 }];
  var a = MO.monteCarloSitios(p, w, { H: [13000, 17000], M: [5e9, 2e10], vFactor: [0.7, 1.3], dDir: [-20, 20] }, sitios, 40, 7);
  var b = MO.monteCarloSitios(p, w, { H: [13000, 17000], M: [5e9, 2e10], vFactor: [0.7, 1.3], dDir: [-20, 20] }, sitios, 40, 7);
  ok(a.sitios[0].p50 === b.sitios[0].p50, "con la misma semilla el Monte Carlo es reproducible");
  ok(a.sitios[0].p05 <= a.sitios[0].p50 && a.sitios[0].p50 <= a.sitios[0].p95, "percentiles en orden");
  var Tab = T.preparar(p, w), det = T.carga(Tab, 0, -20000, 2500);
  var c = MO.monteCarloSitios(p, w, {}, sitios, 5, 1);
  rel(c.sitios[0].p50, det, 1e-12, "sin rangos, todas las corridas dan el valor determinista");
  var ok1 = a.muestras.every(function (s) { return s.p.H >= 13000 && s.p.H <= 17000 && s.p.M >= 5e9 && s.p.M <= 2e10; });
  ok(ok1, "las muestras quedan dentro de los rangos");
  var pm = MO.monteCarloMalla(p, w, {}, { nMin: -1e4, nMax: 1e4, eMin: -5e4, eMax: 0 }, 11, 11, 2500, 1, 3, 1);
  var m = MO.malla(T.preparar(p, w), { nMin: -1e4, nMax: 1e4, eMin: -5e4, eMax: 0 }, 11, 11, 2500), igual = true;
  for (var k = 0; k < m.v.length; k++) if ((m.v[k] >= 1 ? 1 : 0) !== pm.v[k]) igual = false;
  ok(igual, "sin rangos, la probabilidad de superar el umbral es 0 o 1 según la malla determinista");
})();

// ---------------------------------------------------------------- 9. Ajuste a datos sintéticos
(function () {
  var verdad = { zv: 3500, H: 18000, alfa: 3, beta: 2, M: 4e10, phiMin: -5, phiMax: 8, phiMed: 0.5, phiSig: 1.8, C: 0.04, K: 800, FTT: 3000,
                 rhoLit: 2600, rhoPum: 1000, nCol: 25, nPart: 25 };
  var w = [{ z: 0, v: 8, dir: 250 }, { z: 20000, v: 15, dir: 260 }], Tab = T.preparar(verdad, w), pts = [];
  for (var k = 0; k < 40; k++) {
    var r = 5000 + 2000 * k, az = (250 + ((k * 37) % 60) - 30) * Math.PI / 180;
    var n = r * Math.cos(az), e = r * Math.sin(az);
    pts.push({ n: n, e: e, z: 2600, obs: T.carga(Tab, n, e, 2600) });
  }
  pts = pts.filter(function (q) { return q.obs > 0.01; });
  var ini = Object.assign({}, verdad, { M: 1e10, K: 200, phiMed: 1.5 });
  var r1 = MO.ajustar(ini, w, pts, ["M", "K", "phiMed"], "log", { reinicios: 3, maxIt: 400 });
  rel(r1.p.M, verdad.M, 0.02, "el ajuste recupera la masa de datos sin ruido");
  rel(r1.p.K, verdad.K, 0.05, "el ajuste recupera K");
  cerca(r1.p.phiMed, verdad.phiMed, 0.05, "el ajuste recupera la mediana del tamaño");
  ok(r1.medidas.rmsLog < 1e-3, "ajuste casi perfecto sin ruido (" + r1.medidas.rmsLog + ")");
  var r2 = MO.ajustar(ini, w, pts, ["M", "K"], "chi2", { reinicios: 2, maxIt: 300 });
  ok(r2.p.M > 1e10, "con chi cuadrado el ajuste también se acerca a la masa (" + r2.p.M.toExponential(2) + ")");
  var m = MO.medidas([1, 2, 4], [1, 2, 4]);
  ok(m.chi2 === 0 && m.rmse === 0 && m.rmsLog === 0 && m.r2 === 1, "medidas de ajuste perfecto");
  var nm = MO.nelderMead(function (x) { return (x[0] - 1) * (x[0] - 1) + 100 * (x[1] - x[0] * x[0]) * (x[1] - x[0] * x[0]); }, [-1.2, 1], [0.5, 0.5], 5000, 1e-14);
  ok(Math.abs(nm.x[0] - 1) < 1e-3 && Math.abs(nm.x[1] - 1) < 1e-3, "Nelder-Mead encuentra el mínimo de Rosenbrock (" + nm.x + ")");
})();

// ---------------------------------------------------------------- 10. UTM (referencia: PROJ por medio de pyproj, EPSG:327xx)
(function () {
  var REFU = [[0.0497, -78.4845, 17, 780002.6385132645, 10005498.677639447], [-0.077, -77.656, 18, 204347.34390830994, 9991479.972099036],
    [-1.467, -78.442, 17, 784643.7727305007, 9837689.31343064], [0.9, -79.6, 17, 655781.457149252, 10099507.022815937],
    [-2.0, -78.34, 17, 795919.0743465368, 9778699.145896915], [0.5, -77.2, 18, 255143.76931986416, 10055306.075098502],
    [-4.0, -79.9, 17, 622113.7607376646, 9557790.833024522]];
  REFU.forEach(function (r) {
    var g = U.aGeo(r[3], r[4], r[2], true);
    ok(Math.abs(g[0] - r[0]) < 1e-7 && Math.abs(g[1] - r[1]) < 1e-7, "UTM a geográficas en " + r[0] + ", " + r[1] + " (" + g + ")");
    var u = U.aUTM(r[0], r[1], r[2]), N = r[0] < 0 ? u.N : u.N + 1e7;
    ok(Math.abs(u.E - r[3]) < 0.01 && Math.abs(N - r[4]) < 0.01, "geográficas a UTM en " + r[0] + ", " + r[1]);
  });
  ok(U.zona(-78.5) === 17 && U.zona(-77.9) === 18, "zonas UTM del Ecuador continental");
  ok(U.zona(180) === 60 && U.zona(-180) === 1, "límites de zona UTM en el antimeridiano");
  var G = require(path.join(__dirname, "../js/geo.js"));
  var arco = 6378.137 * Math.PI / 900;
  [1, -1].forEach(function (signo) {
    var a = 179.9 * signo, b = -a, rd = G.rumboDistancia(a, 0, b, 0);
    cerca(G.Proyeccion(a, 0).aKm(b, 0)[0], signo * arco, 1e-8, "este local por el camino corto");
    cerca(rd.d, arco, 1e-8, "distancia al cruzar 180 grados");
    ok(rd.az === (signo === 1 ? 90 : 270), "rumbo a través del antimeridiano");
    var z = U.zona(a), este = signo === 1 ? 845121.9459099497 : 154878.05409005034;
    cerca(U.aUTM(0, b, z).E, este, 0.01, "zona del volcán prolongada sobre 180 grados");
    cerca(U.aGeo(este, 0, z, false)[1], b, 1e-7, "longitud UTM al otro lado del meridiano");
    var t = G.tramosGeoJSON([[0, 179 * signo], [2, 181 * signo]]);
    ok(t.length === 2 && t[0][1][0] === signo * 180 && t[1][0][0] === -signo * 180 &&
       t[0][1][1] === 1 && t[1][0][1] === 1, "isopaca cortada con latitud interpolada");
  });
  ok(G.rumboDistancia(-180, 0, 180, 0).d === 0, "las dos escrituras del antimeridiano coinciden");
  ok(G.tramosGeoJSON([[0, 179], [1, 180], [2, 181]]).every(function (l) { return l.length === 2; }), "corte justo en un vértice");
})();

// ---------------------------------------------------------------- 11. Viento de Open-Meteo
(function () {
  var h = { time: ["2026-12-20T18:00"] };
  ME.NIVELES_HPA.forEach(function (p, i) { h["wind_speed_" + p + "hPa"] = [5 + i]; h["wind_direction_" + p + "hPa"] = [90]; h["geopotential_height_" + p + "hPa"] = [1000 * (i + 1)]; });
  h.wind_speed_10hPa = [null];
  var pf = ME.perfilOpenMeteo({ hourly: h });
  ok(pf.length === ME.NIVELES_HPA.length - 1, "se descartan los niveles sin dato");
  ok(pf.every(function (w) { return w.dir === 270; }), "viento del este (90°) lleva la ceniza al oeste (270°)");
  ok(pf.every(function (w, i) { return i === 0 || w.z > pf[i - 1].z; }), "niveles ordenados por altura");
})();

// Listas pegadas
(function () {
  var LE = require(path.join(__dirname, "../js/lectura.js"));
  function med(t) { var r = LE.medidas(t); return r.malas.length ? "malas " + r.malas : r.medidas.map(function (d) { return [d.a, d.b, d.medida, d.z].join("|"); }).join(" "); }
  [["-0.510, -78.567, 2.5", "-0.51|-78.567|2.5|"], ["-0.510; -78.567; 2,5", "-0.51|-78.567|2.5|"], ["-0,510; -78,567; 2,5; 3100", "-0.51|-78.567|2.5|3100"], ["-0,510 -78,567 2,5", "-0.51|-78.567|2.5|"],
    ["780123; 9942100; 2,5", "780123|9942100|2.5|"], ["780123,5; 9942100,2; 2,5", "780123.5|9942100.2|2.5|"], ["# nota\n\n-0.5 -78.5 3", "-0.5|-78.5|3|"]]
    .forEach(function (c) { ok(med(c[0]) === c[1], "medida «" + c[0] + "»: " + med(c[0])); });
  ["-0,510, -78,567, 2,5", "-0.5; -78.5; 2.5x", "-0.5; -78.5", "-0.5; -78.5; 0", "-0,5,-78,5,2,5", "-0.5; -78.5; 2; alta"].forEach(function (t) { ok(med(t) === "malas 1", "medida «" + t + "» se rechaza: " + med(t)); });
  function sit(t) { var r = LE.sitios(t); return r.malas.length ? "malas " + r.malas : r.sitios.map(function (d) { return [d.nombre, d.lat, d.lon, d.z].join("|"); }).join(" "); }
  [["Machachi; -0.510; -78.567; 2940", "Machachi|-0.51|-78.567|2940"], ["Prueba; -1,10; -78,50; 2500", "Prueba|-1.1|-78.5|2500"], ["Baños de Agua,-1.396,-78.42", "Baños de Agua|-1.396|-78.42|"], ["Baños, Tungurahua; -1.396; -78.42", "Baños, Tungurahua|-1.396|-78.42|"]]
    .forEach(function (c) { ok(sit(c[0]) === c[1], "sitio «" + c[0] + "»: " + sit(c[0])); });
  ok(sit("A; 10; 200") === "malas 1" && sit("nombre; lat; lon") === "malas 1", "sitio fuera de rango o encabezado");
  ok(LE.avisoMalas([1, 2, 3, 4, 5, 6, 7]) === "; no entendí las líneas 1, 2, 3, 4, 5 y 2 más" && LE.avisoMalas([3]) === "; no entendí la línea 3" && LE.avisoMalas([]) === "", "aviso de líneas");
})();

// Regresiones de la página. Aquí se usa el extremo corregido de la beta.
(function () {
  var L = require("../js/lectura.js"), C = require("../js/colores.js");
  var p = { zv: 0, H: 10000, M: 1e10, alfa: 3, beta: 2, phiMin: -6, phiMax: 10, phiMed: 2, phiSig: 2,
    C: 0.04, K: 1000, FTT: 3600, rhoLit: 2600, rhoPum: 1000, nCol: 50, nPart: 50 };
  var w = [{ z: 0, v: 10, dir: 270 }], t = T.preparar(p, w);
  var casi = T.preparar(Object.assign({}, p, { zv: 1e-7 }), w);
  rel(T.carga(t, 0, -20000, 0), T.carga(casi, 0, -20000, 1e-7), 1e-7, "continuidad a cota cero");
  ok(T.centroDeMasa(t, 0).every(function (q) { return Number.isFinite(q.x + q.y); }), "centros a cota cero");
  [30, 50, 75, 100].forEach(function (n) {
    var filas = T.preparar(Object.assign({}, p, { nCol: n, beta: 0.5 }), w).filas[20].col;
    function peso(x) { return x * x / Math.sqrt(1 - x); }
    rel(filas[n - 1].m / filas[n - 2].m, peso(0.999) / peso((n - 1) / n), 1e-10, "beta en el tope con " + n + " pasos");
  });
  Object.assign(p, { zv: 3500, H: 17000, phiMed: 5, phiSig: 0.5, M: 1e11 });
  t = T.preparar(p, [{ z: 0, v: 50, dir: 270 }]);
  var l = MO.limitesAuto(t, 3500, 0.1, 750);
  ok(T.carga(t, 0, -158000, 3500) > 0.1 && l.eMin < -158000, "lóbulo separado del centro");
  t = T.preparar(Object.assign({}, p, { M: 1e13, K: 0.1 }), [{ z: 0, v: 0, dir: 270 }]);
  l = MO.limitesAuto(t, 3500, 0.1, 750);
  // Referencia por cuadratura independiente de cada eje, 500 puntos medios en [-8, 8] o menos.
  cerca(MO.masaEnRectangulo(t, 3500, l) / 1e13, 0.7194801, 1e-5, "masa en el recuadro sin doble conteo del pico");
  ok(MO.medidas([2, 2, 2], [1, 2, 2]).r2 === null, "R² sin varianza");
  ok(C.etiqueta(1.5, "kg/m²") === "1.5 kg/m²", "carga de la isopaca sin redondeo a enteros");
  ["\t1\t2\t3", "1,2,3,4", "-0.510,-78.567,2,5", "1;2;1.200", "1;2;1."].forEach(function (s) {
    ok(L.medidas(s).malas[0] === 1, "medidas ambiguas o incompletas " + s);
  });
  ok(L.sitios("\t1\t2\t3").sitios[0].lat === 1 && L.sitios("Lugar,-0,5").malas[0] === 1, "sitios sin desplazamiento");
  ok(ME.perfilOpenMeteo({ hourly: { geopotential_height_500hPa: [5500], wind_speed_500hPa: [10], wind_direction_500hPa: ["90"] } }).length === 0, "dirección con tipo incorrecto");
})();

// ------------------------------------------------------------------ cargas medidas en Tungurahua, agosto de 2006
(function () {
  // Los datos salen de la propia página, para probar lo que se publica.
  var L = require(path.join(__dirname, "../js/lectura.js")), G = require(path.join(__dirname, "../js/geo.js"));
  var app = require("fs").readFileSync(path.join(__dirname, "../js/app.js"), "utf8");
  var texto = new Function(app.match(/var TUNGURAHUA_2006 = [\s\S]*?";\n/)[0] + "return TUNGURAHUA_2006;")();
  var leido = L.medidas(texto), vent = G.Proyeccion(-78.442, -1.467);
  // Distancia al cráter que da la propia tabla 2 de Eychenne et al. (2022), en km.
  var km = [8.5, 7.9, 20.6, 18.1, 12.8, 13.9, 14.9, 20.6, 18.8, 19.9, 17.7, 16.3, 8.8, 14.7, 17.6, 14.6, 16.2, 17.3, 14.1, 11.7, 12.9, 11.0];
  ok(leido.medidas.length === 22 && !leido.malas.length, "22 cargas publicadas de Tungurahua 2006");
  var pts = leido.medidas.map(function (d, k) {
    var g = U.aGeo(d.a, d.b, 17, true), q = vent.aKm(g[1], g[0]);
    cerca(Math.hypot(q[0], q[1]), km[k], 0.6, "distancia al cráter de F" + (k + 1));
    return { n: q[1] * 1000, e: q[0] * 1000, z: 3000, obs: d.medida };
  });
  var p = { zv: 5023, H: 22000, alfa: 3, beta: 2, M: 2e10, phiMin: -6, phiMax: 10, phiMed: -0.4, phiSig: 3, C: 0.04, K: 1900, FTT: 3600, rhoLit: 2600, rhoPum: 1000, nCol: 50, nPart: 50 };
  var t = T.preparar(p, [{ z: 0, v: 5.2, dir: 277 }, { z: 25000, v: 5.2, dir: 277 }]);
  var c = pts.map(function (q) { return T.carga(t, q.n, q.e, q.z); });
  ok(c.every(function (x, k) { return x / pts[k].obs > 0.5 && x / pts[k].obs < 2; }), "el ejemplo da las 22 cargas con un factor menor que 2");
  ok(Math.pow(10, MO.medidas(pts.map(function (q) { return q.obs; }), c).rmsLog) < 1.3, "error típico del ejemplo menor que × 1.3");
  // Con el viento de partida al revés, el ajuste anterior terminaba con la pluma al otro lado y más de 10¹¹ kg.
  [90, 180, 270].forEach(function (dir) {
    var r = MO.ajustar(Object.assign({}, p, { phiMed: 1, phiSig: 2, K: 1000 }), [{ z: 0, v: 10, dir: dir }], pts, ["M", "K", "dDir"], "chi2", {});
    var rumbo = ((dir + r.dDir) % 360 + 360) % 360;
    ok(rumbo > 270 && rumbo < 285 && r.p.M > 1e10 && r.p.M < 3e10, "rumbo y masa desde " + dir + "° (" + rumbo.toFixed(0) + "°, " + r.p.M.toExponential(2) + " kg)");
  });
  // Margen de la masa: con los 22 sitios contiene la publicada (2 × 10¹⁰ kg); con los 7 cercanos no tiene tope.
  function margen(sitios) {
    var r = MO.ajustar(p, [{ z: 0, v: 5.2, dir: 277 }, { z: 25000, v: 5.2, dir: 277 }], sitios, ["M", "K", "phiMed", "vFactor", "dDir"], "log", { reinicios: 1, maxIt: 200 });
    return MO.margenMasa(r.p, r.perfil, sitios, "log");
  }
  var g = margen(pts), h = margen(pts.filter(function (q, k) { return km[k] < 14 && Math.hypot(q.n, q.e) < 14000; }));
  ok(!g.abiertoLo && !g.abiertoHi && g.lo < 2e10 && g.hi > 2e10 && g.hi / g.lo > 5 && g.hi / g.lo < 60, "margen de la masa con 22 sitios: " + g.lo.toExponential(1) + " a " + g.hi.toExponential(1));
  ok(h.abiertoHi && h.lo < 2e10, "con los sitios a menos de 14 km la masa no tiene tope");
  // Con la altura como rango el margen nunca se acorta, y con los 22 sitios casi no cambia: lo que falla en altura lo
  // compensan el viento, la difusión y el tamaño de grano.
  var r22 = MO.ajustar(p, [{ z: 0, v: 5.2, dir: 277 }, { z: 25000, v: 5.2, dir: 277 }], pts, ["M", "K", "phiMed", "vFactor", "dDir"], "log", { reinicios: 1, maxIt: 200 });
  var g2 = MO.margenMasa(r22.p, r22.perfil, pts, "log", { errorAltura: 0.2 });
  ok(g.altura === null && Math.abs(g2.altura[0] - (5023 + 0.8 * 16977)) < 1 && Math.abs(g2.altura[1] - (5023 + 1.2 * 16977)) < 1, "la altura se mueve 20 % desde el cráter");
  ok(g2.lo < 1.02 * g.lo && g2.hi > 0.98 * g.hi && g2.hi < 2 * g.hi && !g2.abiertoHi, "margen con la altura como rango: " + g2.lo.toExponential(1) + " a " + g2.hi.toExponential(1));
  // Aviso de nube paraguas: 9 × 10⁶ kg/s con la relación de Mastin et al. (2009), H = 2 V^0.241 y 2500 kg/m³.
  var hP = 2 * Math.pow(9e6 / 2500, 0.241);
  ok(!MO.cabeParaguas(hP - 0.1) && MO.cabeParaguas(hP + 0.1) && hP > 14 && hP < 14.8, "aviso de nube paraguas desde " + hP.toFixed(1) + " km sobre el cráter");
  // Valores de F al 95 % con 1 grado de libertad arriba (tablas): 6.61 con 5 abajo, 4.17 con 30.
  cerca(MO.limiteMasa(18), 1 + 6.61 / 5, 1e-12, "corte con 18 medidas"); cerca(MO.limiteMasa(93), 1 + 4.17 / 30, 5e-4, "corte con 93 medidas");
})();

// ---------------------------------------------------------------- ajuste: mínimos falsos con depósitos finos y viento lejos del real
(function () {
  // Con estos 30 puntos el ajuste de 2026-12-29 terminaba con la pluma al otro lado (309°) y la masa en el tope, 10¹⁴ kg.
  var v = { zv: 1400, H: 8000, alfa: 2, beta: 2, M: 1e10, phiMin: -5, phiMax: 6, phiMed: 2, phiSig: 2, C: 0.04, K: 3000, FTT: 300, rhoLit: 2600, rhoPum: 1000, nCol: 20, nPart: 22 };
  var t = T.preparar(v, [{ z: 0, v: 3, dir: 120 }, { z: 11000, v: 20, dir: 120 }]), pts = [];
  for (var i = 0; i < 30; i++) {
    var d = 1500 * Math.pow(30, i / 29), a = (100 + (i * 37) % 40) * Math.PI / 180, n = d * Math.cos(a), e = d * Math.sin(a);
    pts.push({ n: n, e: e, z: 300, obs: T.carga(t, n, e, 300) * Math.exp(0.25 * Math.sin(i * 2.4)) });
  }
  var r = MO.ajustar(Object.assign({}, v, { K: 1000, phiMed: 0, FTT: 100 }), [{ z: 0, v: 3, dir: 135 }, { z: 11000, v: 20, dir: 135 }], pts, ["M", "K", "vFactor", "dDir"], "log", { reinicios: 3, maxIt: 300 });
  var rumbo = (r.perfil[0].dir % 360 + 360) % 360;
  ok(Math.abs(rumbo - 120) < 3, "el ajuste encuentra el rumbo real (" + rumbo.toFixed(0) + "°)");
  ok(r.p.M > 5e9 && r.p.M < 2e10, "y la masa sin irse al tope (" + r.p.M.toExponential(2) + " kg)");
})();

console.log(resumen1.join("\n"));
console.log(total + " pruebas, " + fallas + " fallas");
process.exit(fallas ? 1 : 0);
