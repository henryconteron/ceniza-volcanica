/* Genera tests/referencias.json corriendo el programa Tephra2 original.
   Uso: node tests/generar_referencias.js /ruta/al/ejecutable/tephra2

   Tephra2 (GPL-3) no se incluye en este repositorio. Para compilarlo:
     git clone https://github.com/geoscience-community-codes/tephra2.git
     Se compiló forward_src/new_tephra.c y common_src/tephra2_calc.c con gcc
     (cambiando GC_MALLOC por calloc), e imprimiendo la carga con %.15g en
     lugar de %g para comparar más cifras. Nada más se cambió. */
"use strict";
var fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
var exe = process.argv[2];
if (!exe) { console.error("Uso: node tests/generar_referencias.js /ruta/a/tephra2"); process.exit(1); }

var E0 = 780000, N0 = 9800000;   // centro de emisión en coordenadas UTM ficticias

var ESCENARIOS = [
  { nombre: "Colima (ejemplo que trae Tephra2)",
    p: { zv: 3850, H: 24000, alfa: 1.04487, beta: 1.46425, M: 1.43693e11, phiMin: -7, phiMax: 7, phiMed: 1.75841, phiSig: 2.38074,
         C: 0.04, K: 5138, FTT: 1419, rhoLit: 2700, rhoPum: 1024, nCol: 75, nPart: 75 },
    viento: [[149, 3.0, 156.0], [817, 2.9, 139.2], [1538, 1.6, 90.0], [3158, 8.0, 10.8], [4403, 10.9, 10.1], [5841, 14.0, 30.0],
             [7539, 19.5, 25.2], [9624, 19.1, 27.4], [10881, 20.2, 30.4], [12348, 23.9, 30.6], [14142, 24.6, 40.6], [16551, 18.4, 35.5],
             [18622, 7.5, 62.1], [20633, 2.3, 61.2], [23749, 8.8, 42.7], [26296, 16.5, 70.9], [30822, 18.9, 89.1]],
    radio: 60000, cotas: [0, 1500, 3000] },
  { nombre: "Andino subpliniano, viento al oeste que gira con la altura",
    p: { zv: 5023, H: 21000, alfa: 3, beta: 2, M: 5e10, phiMin: -6, phiMax: 10, phiMed: 1, phiSig: 2, C: 0.04, K: 1000, FTT: 3600,
         rhoLit: 2600, rhoPum: 1000, nCol: 60, nPart: 64 },
    viento: [[2000, 4, 250], [6000, 9, 265], [12000, 18, 280], [17000, 25, 300], [25000, 12, 320]],
    radio: 80000, cotas: [2500, 2800, 3600, 5500] },
  { nombre: "Sin viento",
    p: { zv: 3356, H: 25000, alfa: 2, beta: 2, M: 2.5e11, phiMin: -7, phiMax: 8, phiMed: 0.8, phiSig: 2.3, C: 0.04, K: 9500, FTT: 2000,
         rhoLit: 2500, rhoPum: 1000, nCol: 50, nPart: 50 },
    viento: [[0, 0, 0], [30000, 0, 0]], radio: 40000, cotas: [2000, 3356] },
  { nombre: "Dirección que cruza el norte (Tephra2 interpola los grados en línea recta)",
    p: { zv: 4000, H: 12000, alfa: 1.5, beta: 1.2, M: 2e9, phiMin: -4, phiMax: 9, phiMed: 2.5, phiSig: 1.5, C: 0.04, K: 200, FTT: 800,
         rhoLit: 2700, rhoPum: 1200, nCol: 40, nPart: 52 },
    viento: [[3000, 6, 340], [8000, 12, 20], [15000, 15, 40]], radio: 50000, cotas: [1000, 3000] },
  { nombre: "Viento que empieza por encima del centro de emisión",
    p: { zv: 3000, H: 9000, alfa: 1, beta: 1, M: 1e9, phiMin: -5, phiMax: 6, phiMed: 0, phiSig: 1.8, C: 0.04, K: 50, FTT: 50000,
         rhoLit: 2500, rhoPum: 900, nCol: 30, nPart: 44 },
    viento: [[6000, 10, 90], [9000, 20, 100]], radio: 30000, cotas: [500, 2900] },
  { nombre: "Todo en régimen de ley de potencia (umbral muy bajo)",
    p: { zv: 2000, H: 15000, alfa: 4, beta: 1.5, M: 1e10, phiMin: -2, phiMax: 10, phiMed: 3, phiSig: 2.5, C: 0.04, K: 100, FTT: 10,
         rhoLit: 2650, rhoPum: 1100, nCol: 45, nPart: 48 },
    viento: [[1000, 5, 180], [10000, 15, 200], [20000, 20, 210]], radio: 120000, cotas: [0, 1999] }
];

function puntos(radio, cotas) {
  var pts = [], n = 0;
  for (var a = 0; a < 360; a += 30) for (var f = 0.03; f <= 1.0001; f *= 2.2) {
    var r = radio * f, az = (a + 7 * f) * Math.PI / 180;
    pts.push([Math.sin(az) * r, Math.cos(az) * r, cotas[n++ % cotas.length]]);
  }
  pts.push([0, 0, cotas[0]]);
  return pts;
}

var tmp = fs.mkdtempSync(path.join(os.tmpdir(), "t2-"));
var salida = { generado: new Date().toISOString().slice(0, 10), programa: "Tephra2 (geoscience-community-codes/tephra2, forward_src)", escenarios: [] };
ESCENARIOS.forEach(function (e, k) {
  var p = e.p;
  var conf = ["VENT_EASTING " + E0, "VENT_NORTHING " + N0, "VENT_ELEVATION " + p.zv, "PLUME_HEIGHT " + p.H,
    "ALPHA " + p.alfa, "BETA " + p.beta, "ERUPTION_MASS " + p.M, "MAX_GRAINSIZE " + p.phiMin, "MIN_GRAINSIZE " + p.phiMax,
    "MEDIAN_GRAINSIZE " + p.phiMed, "STD_GRAINSIZE " + p.phiSig, "EDDY_CONST " + p.C, "DIFFUSION_COEFFICIENT " + p.K,
    "FALL_TIME_THRESHOLD " + p.FTT, "LITHIC_DENSITY " + p.rhoLit, "PUMICE_DENSITY " + p.rhoPum,
    "COL_STEPS " + p.nCol, "PART_STEPS " + p.nPart, "PLUME_MODEL 2"].join("\n") + "\n";
  var pts = puntos(e.radio, e.cotas);
  var fc = path.join(tmp, "c" + k), fp = path.join(tmp, "p" + k), fw = path.join(tmp, "w" + k);
  fs.writeFileSync(fc, conf);
  fs.writeFileSync(fp, pts.map(function (q) { return (E0 + q[0]).toFixed(3) + " " + (N0 + q[1]).toFixed(3) + " " + q[2]; }).join("\n") + "\n");
  fs.writeFileSync(fw, e.viento.map(function (w) { return w.join(" "); }).join("\n") + "\n");
  var out = cp.execFileSync(exe, [fc, fp, fw], { cwd: tmp, stdio: ["ignore", "pipe", "ignore"] }).toString();
  var filas = out.split("\n").filter(function (l) { return l && l[0] !== "#"; }).map(function (l) {
    var c = l.trim().split(/\s+/).map(Number);
    return { e: c[0] - E0, n: c[1] - N0, z: c[2], carga: c[3], porcentajes: c.slice(4) };
  });
  salida.escenarios.push({ nombre: e.nombre, p: p, viento: e.viento.map(function (w) { return { z: w[0], v: w[1], dir: w[2] }; }), puntos: filas });
  console.log(e.nombre + ": " + filas.length + " puntos");
});
fs.writeFileSync(path.join(__dirname, "referencias.json"), JSON.stringify(salida));
