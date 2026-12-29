/* Modelo de advección-difusión de caída de tefra (tipo Tephra2).
   Escrito desde las ecuaciones de Suzuki (1983), Bonadonna et al. (1998, 2005)
   y Connor y Connor (2006), siguiendo las mismas discretizaciones que el
   programa de código abierto Tephra2 (Bonadonna, Connor, Connor y Hincks),
   para que los resultados sean comparables. La metodología explica
   cada paso y en qué difiere de lo impreso en los artículos.

   Coordenadas: x = norte, y = este, en metros, con el centro de emisión en (0, 0).
   Viento: altura (m s.n.m.), rapidez (m/s) y dirección HACIA donde sopla (° desde el norte). */
(function (root) {
  "use strict";

  var G = 9.81;                  // m/s²
  var RHO_AIRE_0 = 1.293;        // kg/m³ al nivel del mar
  var H_ESCALA = 8200;           // m, escala de altura de la densidad del aire
  var MU_AIRE = 1.8325e-5;       // Pa·s
  var PHI_LITICO = 7.0;          // φ desde el que la partícula tiene densidad lítica
  var PHI_PUMEX = -1.0;          // φ hasta el que tiene densidad de pómez
  var RAD = Math.PI / 180;

  function phiAm(phi) { return 0.001 * Math.pow(2, -phi); }

  /* Densidad de la partícula: lineal en φ entre la de pómez (φ ≤ −1) y la lítica (φ ≥ 7). */
  function densidadParticula(phi, rhoLit, rhoPum) {
    if (phi >= PHI_LITICO) return rhoLit;
    if (phi <= PHI_PUMEX) return rhoPum;
    return rhoLit - (rhoLit - rhoPum) * (phi - PHI_LITICO) / (PHI_PUMEX - PHI_LITICO);
  }

  function densidadAire(z) { return RHO_AIRE_0 * Math.exp(-z / H_ESCALA); }

  /* Velocidad terminal (m/s) con las expresiones de Bonadonna et al. (1998, p. 177)
     y los cortes de Tephra2 (6 y 500). El artículo usa 0,4 y 500. */
  function velocidadTerminal(z, d, rhoP) {
    var ra = densidadAire(z);
    var v = rhoP * G * d * d / (18 * MU_AIRE), reg = "laminar";
    var re = d * ra * v / MU_AIRE;
    if (re >= 6) {
      v = d * Math.pow(4 * G * G * rhoP * rhoP / (225 * MU_AIRE * ra), 1 / 3);
      reg = "intermedio";
      re = d * ra * v / MU_AIRE;
      if (re >= 500) { v = Math.sqrt(3.1 * rhoP * G * d / ra); reg = "turbulento"; re = d * ra * v / MU_AIRE; }
    }
    return { v: v, re: re, regimen: reg, rhoAire: ra };
  }

  function tiempoCaida(z, capa, d, rhoP) { return capa / velocidadTerminal(z, d, rhoP).v; }

  /* Viento en cada nivel de la columna: interpolación lineal en la altura
     (rapidez y dirección por separado), como Tephra2. Por debajo del primer
     dato se interpola desde cero a 0 m; por encima del último se usa el último. */
  function vientoEnNiveles(perfil, zv, H, nCol) {
    var paso = (H - zv) / nCol, nivel = zv, W = [];
    for (var j = 0; j <= nCol; j++) {
      var h0 = 0, d0 = 0, s0 = 0, hallado = null;
      for (var k = 0; k < perfil.length; k++) {
        var p = perfil[k];
        if (p.z >= nivel) {
          if (p.z === nivel) hallado = { v: p.v, dir: p.dir };
          else hallado = {
            dir: (p.dir - d0) * (nivel - h0) / (p.z - h0) + d0,
            v: (p.v - s0) * (nivel - h0) / (p.z - h0) + s0
          };
          break;
        }
        h0 = p.z; d0 = p.dir; s0 = p.v;
      }
      if (!hallado) hallado = { v: s0, dir: d0 };
      W.push({ z: nivel, v: hallado.v, dir: hallado.dir * RAD });
      nivel += paso;
    }
    return W;
  }

  /* Hace que las direcciones consecutivas del perfil no salten más de 180°,
     para que la interpolación lineal vaya por el camino corto (350° → 10° pasa por 0°). */
  function desenrollarDirecciones(perfil) {
    var out = [], prev = null;
    perfil.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (p) {
      var d = p.dir;
      if (prev !== null) {
        var delta = (d - prev) % 360;
        d = prev + (delta > 180 ? delta - 360 : delta < -180 ? delta + 360 : delta);
      }
      out.push({ z: p.z, v: p.v, dir: d }); prev = d;
    });
    return out;
  }

  /* Si el perfil empieza por encima del suelo, repite el primer dato a 0 m. Tephra2 interpola desde rapidez y
     dirección cero al nivel del mar: el viento se frena y además gira hacia el norte (0°), un giro que no está
     en los datos y que depende de si la dirección se escribe 350° o −10°. */
  function extenderHaciaAbajo(perfil) {
    return perfil.length && perfil[0].z > 0 ? [{ z: 0, v: perfil[0].v, dir: perfil[0].dir }].concat(perfil) : perfil;
  }

  /* Distribución beta sin normalizar, como en Tephra2 (con el desplazamiento de 0.001 en los extremos). */
  function betaSinNorm(x, a1, b1) { return Math.pow(x, a1) * Math.pow(1 - x, b1); }

  /* Prepara la tabla de integración: para cada tamaño (i) y nivel de liberación (j),
     la masa, el tiempo de caída hasta la altura del centro de emisión, el
     desplazamiento por el viento y los tiempos de difusión en la pluma. */
  function preparar(p, perfil, referenciaTephra2) {
    var nCol = p.nCol || 100, nPart = p.nPart || 100;
    var zv = p.zv, H = p.H;
    if (!(H > zv)) throw new Error("La altura de la columna debe ser mayor que la del centro de emisión.");
    if (!(p.phiSig > 0)) throw new Error("La desviación estándar del tamaño de grano debe ser mayor que cero.");
    var W = vientoEnNiveles(perfil, zv, H, nCol);
    var anchoPart = (p.phiMax - p.phiMin) / nPart;
    var seccion = H - zv, paso = seccion / nCol, pasoNorm = paso / seccion;
    var a1 = p.alfa - 1, b1 = p.beta - 1;

    // El último índice siempre representa el tope, aunque sumar 1/N dé 0.9999999999999999.
    // Solo para cotejar las referencias históricas se reproduce la suma en coma flotante.
    function abscisa(j, x) {
      if (!referenciaTephra2 && j === nCol - 1) return 0.999;
      return x <= 0 ? x + 0.001 : (x >= 1 ? x - 0.001 : x);
    }
    var totCol = 0, x = 0;
    for (var j = 0; j < nCol; j++) {
      x += pasoNorm;
      var x1 = abscisa(j, x);
      totCol += betaSinNorm(x1, a1, b1);
    }
    // Normalización del tamaño de grano.
    var dosS2 = 2 * p.phiSig * p.phiSig, c0 = 1 / (2.506628 * p.phiSig);
    function pdfGrano(y) { var d = y - p.phiMed; return c0 * Math.exp(-d * d / dosS2) * anchoPart; }
    var totPart = 0, y = p.phiMin;
    for (var i = 0; i < nPart; i++) { totPart += pdfGrano(y); y += anchoPart; }
    var totP = totCol * totPart;

    var filas = [];
    y = p.phiMin;
    for (i = 0; i < nPart; i++) {
      var rho = densidadParticula(y, p.rhoLit, p.rhoPum), d = phiAm(y);
      var probPart = pdfGrano(y);
      var col = new Array(nCol);
      var tCum = 0, wx = 0, wy = 0, z = zv, xn = 0;
      for (j = 0; j < nCol; j++) {
        z += paso; xn += pasoNorm;
        var tc = tiempoCaida(z, paso, d, rho);
        var h = z - zv;
        var tFino = Math.pow(0.2 * h * h, 0.4);
        var tGrueso = 0.0032 * h * h / p.K;
        wx += tc * W[j + 1].v * Math.cos(W[j + 1].dir);
        wy += tc * W[j + 1].v * Math.sin(W[j + 1].dir);
        tCum += tc;
        var xc = abscisa(j, xn);
        var probCol = betaSinNorm(xc, a1, b1);
        col[j] = { z: z, t: tCum, wx: wx, wy: wy, tFino: tFino, tGrueso: tGrueso, m: p.M * probCol * probPart / totP };
      }
      filas.push({ phi: y, d: d, rho: rho, col: col });
      y += anchoPart;
    }
    return { p: p, W: W, filas: filas, nCol: nCol, nPart: nPart, anchoPart: anchoPart,
             C85: p.C * 8 / 5, K: p.K, FTT: p.FTT };
  }

  /* Carga de tefra (kg/m²) en un punto (norte, este, cota del terreno en m).
     Si porTamano es un arreglo, se llena con la carga de cada clase de tamaño. */
  function carga(T, xN, yE, zp, porTamano) {
    var p = T.p, total = 0;
    var capa = p.zv - zp;
    var v0 = capa > 0 && p.zv > 0 ? T.W[0].v * zp / p.zv : 0;
    var cw = Math.cos(T.W[0].dir) * v0, sw = Math.sin(T.W[0].dir) * v0;
    for (var i = 0; i < T.nPart; i++) {
      var f = T.filas[i], adj = capa > 0 ? tiempoCaida(p.zv, capa, f.d, f.rho) : 0;
      var sub = 0;
      for (var j = 0; j < T.nCol; j++) {
        var c = f.col[j];
        if (c.m === 0) continue;
        var tt = c.t + adj;
        var ax = (c.wx + cw * adj) / tt, ay = (c.wy + sw * adj) / tt;
        if (!ax) ax = 0.001;
        if (!ay) ay = 0.001;
        var dir = ax < 0 ? Math.atan(ay / ax) + Math.PI : Math.atan(ay / ax);
        var rap = Math.sqrt(ax * ax + ay * ay);
        var S = tt >= T.FTT ? T.C85 * Math.pow(tt + c.tFino, 2.5) : 4 * T.K * (tt + c.tGrueso);
        var co = Math.cos(dir), si = Math.sin(dir);
        var xp = xN * co + yE * si, yp = yE * co - xN * si;
        var dx = xp - rap * tt;
        sub += c.m / (Math.PI * S) * Math.exp(-(dx * dx + yp * yp) / S);
      }
      if (porTamano) porTamano[i] = sub;
      total += sub;
    }
    return total;
  }

  /* Lo que no depende del punto, para una cota del terreno dada: cada parcela
     (tamaño i, nivel j) queda como una gaussiana con centro (xc, yc), su
     factor S y su amplitud m/(πS). Es la misma cuenta que carga(), reordenada,
     y permite calcular mallas mucho más rápido. */
  function precomputar(T, zp) {
    var p = T.p, capa = p.zv - zp, v0 = capa > 0 && p.zv > 0 ? T.W[0].v * zp / p.zv : 0;
    var cw = Math.cos(T.W[0].dir) * v0, sw = Math.sin(T.W[0].dir) * v0;
    var n = T.nPart * T.nCol, A = new Float64Array(n), XC = new Float64Array(n), YC = new Float64Array(n), IS = new Float64Array(n);
    var bin = new Int32Array(n), k = 0;
    for (var i = 0; i < T.nPart; i++) {
      var f = T.filas[i], adj = capa > 0 ? tiempoCaida(p.zv, capa, f.d, f.rho) : 0;
      for (var j = 0; j < T.nCol; j++) {
        var c = f.col[j];
        if (!(c.m > 0)) continue;
        var tt = c.t + adj;
        var ax = (c.wx + cw * adj) / tt, ay = (c.wy + sw * adj) / tt;
        if (!ax) ax = 0.001;
        if (!ay) ay = 0.001;
        var S = tt >= T.FTT ? T.C85 * Math.pow(tt + c.tFino, 2.5) : 4 * T.K * (tt + c.tGrueso);
        A[k] = c.m / (Math.PI * S); XC[k] = ax * tt; YC[k] = ay * tt; IS[k] = 1 / S; bin[k] = i; k++;
      }
    }
    return { n: k, A: A, XC: XC, YC: YC, IS: IS, bin: bin, zp: zp };
  }

  function cargaRapida(P, xN, yE, porTamano) {
    var s = 0, A = P.A, XC = P.XC, YC = P.YC, IS = P.IS;
    for (var k = 0; k < P.n; k++) {
      var dx = xN - XC[k], dy = yE - YC[k], q = (dx * dx + dy * dy) * IS[k];
      if (q < 700) {
        var v = A[k] * Math.exp(-q);
        s += v;
        if (porTamano) porTamano[P.bin[k]] += v;
      }
    }
    return s;
  }

  /* Centro y dispersión de cada parcela, para elegir límites de malla automáticos. */
  function centroDeMasa(T, zp) {
    // Posición media y dispersión de cada parcela, para límites de malla automáticos.
    var p = T.p, capa = p.zv - zp, v0 = capa > 0 && p.zv > 0 ? T.W[0].v * zp / p.zv : 0;
    var cw = Math.cos(T.W[0].dir) * v0, sw = Math.sin(T.W[0].dir) * v0;
    var out = [];
    for (var i = 0; i < T.nPart; i++) {
      var f = T.filas[i], adj = capa > 0 ? tiempoCaida(p.zv, capa, f.d, f.rho) : 0;
      for (var j = 0; j < T.nCol; j++) {
        var c = f.col[j]; if (!(c.m > 0)) continue;
        var tt = c.t + adj;
        var S = tt >= T.FTT ? T.C85 * Math.pow(tt + c.tFino, 2.5) : 4 * T.K * (tt + c.tGrueso);
        out.push({ m: c.m, x: c.wx + cw * adj, y: c.wy + sw * adj, s: Math.sqrt(S / 2) });
      }
    }
    return out;
  }

  var api = {
    preparar: preparar, carga: carga, precomputar: precomputar, cargaRapida: cargaRapida, centroDeMasa: centroDeMasa,
    velocidadTerminal: velocidadTerminal, densidadParticula: densidadParticula,
    densidadAire: densidadAire, phiAm: phiAm, vientoEnNiveles: vientoEnNiveles,
    desenrollarDirecciones: desenrollarDirecciones, extenderHaciaAbajo: extenderHaciaAbajo,
    CONST: { G: G, RHO_AIRE_0: RHO_AIRE_0, H_ESCALA: H_ESCALA, MU_AIRE: MU_AIRE, PHI_LITICO: PHI_LITICO, PHI_PUMEX: PHI_PUMEX }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TEFRA = api;
})(this);
