/* Capa de cálculo sobre el modelo de tefra: malla, sitios, incertidumbre por
   Monte Carlo, isolíneas, ajuste a datos de campo y relaciones de masa. */
(function (root) {
  "use strict";
  var T = (typeof module !== "undefined" && module.exports) ? require("./tephra.js") : root.TEFRA;

  /* ---------------------------------------------------------------- masa */
  var RHO_DRE = 2500;   // kg/m³, Mastin et al. (2009)
  /* Mastin et al. (2009), ec. 1: H = 2.00 V^0.241, H en km sobre el centro de emisión, V en m³/s de roca densa. */
  function caudalMastin(hKmSobreCrater) { return Math.pow(hKmSobreCrater / 2.0, 1 / 0.241); }
  function alturaMastin(caudalDRE) { return 2.0 * Math.pow(caudalDRE, 0.241); }
  /* ¿La columna es tan intensa como las que forman nube paraguas? La más débil de las tres que modelan Mastin y
     Van Eaton (2020), Calbuco 2015, emitía de 9 a 16 × 10⁶ kg/s. Aquí el caudal sale de la altura. */
  var CAUDAL_PARAGUAS = 9e6;
  function cabeParaguas(hKmSobreCrater) { return caudalMastin(hKmSobreCrater) * RHO_DRE >= CAUDAL_PARAGUAS; }
  function masaMastin(hKmSobreCrater, duracionS) { return caudalMastin(hKmSobreCrater) * RHO_DRE * duracionS; }

  /* ---------------------------------------------------------------- generador aleatorio reproducible */
  function azar(semilla) {
    var s = (semilla >>> 0) || 123456789;
    return function () {   // mulberry32
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------------------------------------------------------- límites automáticos */
  /* Rectángulo (m, norte/este respecto del centro) que contiene la tefra hasta
     una carga de corte, a partir del centro y la dispersión de cada parcela. */
  function limitesAuto(Tab, zp, cargaCorte, maxKm) {
    var parc = T.centroDeMasa(Tab, zp);
    var xmin = 0, xmax = 0, ymin = 0, ymax = 0;
    parc.forEach(function (q) {
      // Radio al que la gaussiana de esta parcela cae por debajo del corte.
      var pico = q.m / (2 * Math.PI * q.s * q.s);
      if (!(pico > cargaCorte)) return;
      var r = q.s * Math.sqrt(2 * Math.log(pico / cargaCorte));
      xmin = Math.min(xmin, q.x - r); xmax = Math.max(xmax, q.x + r);
      ymin = Math.min(ymin, q.y - r); ymax = Math.max(ymax, q.y + r);
    });
    var margen = 0.05 * Math.max(xmax - xmin, ymax - ymin, 2000);
    var l = { nMin: xmin - margen, nMax: xmax + margen, eMin: ymin - margen, eMax: ymax + margen, recortado: false };
    // La suma de todas las parcelas llega más lejos que cada una por separado: se abre cada lado
    // hasta que en ese borde la carga total baje del corte. Sin esto se cortaban el área y el alcance.
    var P = T.precomputar(Tab, zp), t0 = maxKm ? maxKm * 1000 : 2e6, abrio = true, vueltas = 0;
    function enBorde(lado) {
      var mx = 0, ns = lado[0] === "n";
      for (var i = 0; i <= 40; i++) {
        var f = i / 40;
        mx = Math.max(mx, ns ? T.cargaRapida(P, l[lado], l.eMin + f * (l.eMax - l.eMin)) : T.cargaRapida(P, l.nMin + f * (l.nMax - l.nMin), l[lado]));
      }
      return mx;
    }
    while (abrio && vueltas++ < 60) {
      abrio = false;
      ["nMin", "nMax", "eMin", "eMax"].forEach(function (lado) {
        if (Math.abs(l[lado]) >= t0 || !(enBorde(lado) > cargaCorte)) return;
        var paso = Math.max(1000, 0.12 * (lado[0] === "n" ? l.nMax - l.nMin : l.eMax - l.eMin));
        l[lado] += lado.slice(1) === "Min" ? -paso : paso; abrio = true;
      });
    }
    // Puede haber lóbulos separados del cráter. En cada rectángulo, la suma de los
    // máximos individuales (punto más próximo a cada centro) acota la carga total.
    // Solo subdividir las cajas exteriores que aún puedan superar el corte.
    function cubrir(a, b, c, d) {
      if (a >= b || c >= d || (a >= l.nMin && b <= l.nMax && c >= l.eMin && d <= l.eMax)) return;
      var suma = 0;
      for (var i = 0; i < P.n && suma < cargaCorte; i++) {
        var x = Math.max(0, a - P.XC[i], P.XC[i] - b), y = Math.max(0, c - P.YC[i], P.YC[i] - d);
        suma += P.A[i] * Math.exp(-(x * x + y * y) * P.IS[i]);
      }
      if (suma < cargaCorte) return;
      var n = (a + b) / 2, e = (c + d) / 2;
      if (Math.max(b - a, d - c) <= 500) {
        l.nMin = Math.min(l.nMin, a); l.nMax = Math.max(l.nMax, b);
        l.eMin = Math.min(l.eMin, c); l.eMax = Math.max(l.eMax, d);
        if (maxKm && (a <= -t0 || c <= -t0 || b >= t0 || d >= t0)) l.recortado = true;
      } else if (b - a >= d - c) {
        cubrir(a, n, c, d); cubrir(n, b, c, d);
      } else {
        cubrir(a, b, c, e); cubrir(a, b, e, d);
      }
    }
    if (cargaCorte > 0) {
      var sur = Math.max(-t0, l.nMin), norte = Math.min(t0, l.nMax);
      cubrir(-t0, sur, -t0, t0); cubrir(norte, t0, -t0, t0);
      cubrir(sur, norte, -t0, l.eMin); cubrir(sur, norte, l.eMax, t0);
    }
    if (maxKm) {
      var t = maxKm * 1000;
      ["nMin", "eMin"].forEach(function (k) { if (l[k] < -t) { l[k] = -t; l.recortado = true; } });
      ["nMax", "eMax"].forEach(function (k) { if (l[k] > t) { l[k] = t; l.recortado = true; } });
    }
    return l;
  }

  /* ---------------------------------------------------------------- malla */
  function malla(Tab, lim, nx, ny, zp) {
    var v = new Float64Array(nx * ny), P = T.precomputar(Tab, zp);
    var de = (lim.eMax - lim.eMin) / (nx - 1), dn = (lim.nMax - lim.nMin) / (ny - 1);
    for (var j = 0; j < ny; j++) {
      var n = lim.nMax - j * dn;            // fila 0 arriba (norte)
      for (var i = 0; i < nx; i++) v[j * nx + i] = T.cargaRapida(P, n, lim.eMin + i * de);
    }
    return { nx: nx, ny: ny, lim: lim, v: v, de: de, dn: dn };
  }

  // Integral separable de m/(πS) exp(−r²/S) sobre el rectángulo. La regla
  // del trapecio en una malla gruesa puede sobrerrepresentar un pico estrecho.
  // erf(x) = 2 exp(−x²) / √π · [x + 2x³/3 + 4x⁵/(3·5) + …].
  function erf(x) {
    if (Math.abs(x) >= 6) return Math.sign(x);
    var term = x, suma = x;
    for (var k = 1; k < 140; k++) {
      term *= 2 * x * x / (2 * k + 1);
      suma += term;
      if (Math.abs(term) <= 1e-16 * Math.abs(suma)) break;
    }
    return 2 * Math.exp(-x * x) * suma / Math.sqrt(Math.PI);
  }
  function masaEnRectangulo(Tab, zp, l) {
    var P = T.precomputar(Tab, zp), total = 0;
    for (var i = 0; i < P.n; i++) {
      var k = Math.sqrt(P.IS[i]), x = P.XC[i], y = P.YC[i];
      var n = erf((l.nMax - x) * k) - erf((l.nMin - x) * k);
      var e = erf((l.eMax - y) * k) - erf((l.eMin - y) * k);
      total += P.A[i] * Math.PI / P.IS[i] * Math.max(0, n) * Math.max(0, e) / 4;
    }
    return total;
  }

  /* Masa dentro de la malla (regla del trapecio), para comprobar la conservación. */
  function masaEnMalla(m) {
    var s = 0;
    for (var j = 0; j < m.ny; j++) for (var i = 0; i < m.nx; i++) {
      var w = (i === 0 || i === m.nx - 1 ? 0.5 : 1) * (j === 0 || j === m.ny - 1 ? 0.5 : 1);
      s += w * m.v[j * m.nx + i];
    }
    return s * m.de * m.dn;
  }

  /* ---------------------------------------------------------------- isolíneas (cuadrados que marchan) */
  /* Devuelve segmentos [[x1,y1,x2,y2],...] en índices de malla (i columna, j fila) para cada nivel. */
  function isolineas(m, niveles) {
    var nx = m.nx, ny = m.ny, v = m.v, res = [];
    niveles.forEach(function (c) {
      var segs = [];
      for (var j = 0; j < ny - 1; j++) for (var i = 0; i < nx - 1; i++) {
        var a = v[j * nx + i], b = v[j * nx + i + 1], d = v[(j + 1) * nx + i], cc = v[(j + 1) * nx + i + 1];
        // esquinas: a (i,j) b (i+1,j) cc (i+1,j+1) d (i,j+1)
        var k = (a >= c ? 8 : 0) | (b >= c ? 4 : 0) | (cc >= c ? 2 : 0) | (d >= c ? 1 : 0);
        if (k === 0 || k === 15) continue;
        var top = [i + f(a, b), j], der = [i + 1, j + f(b, cc)], abj = [i + f(d, cc), j + 1], izq = [i, j + f(a, d)];
        var centro = (a + b + cc + d) / 4;
        switch (k) {
          case 1: case 14: segs.push(izq.concat(abj)); break;
          case 2: case 13: segs.push(abj.concat(der)); break;
          case 3: case 12: segs.push(izq.concat(der)); break;
          case 4: case 11: segs.push(top.concat(der)); break;
          case 6: case 9: segs.push(top.concat(abj)); break;
          case 7: case 8: segs.push(izq.concat(top)); break;
          case 5: if (centro >= c) { segs.push(izq.concat(top)); segs.push(abj.concat(der)); } else { segs.push(izq.concat(abj)); segs.push(top.concat(der)); } break;
          case 10: if (centro >= c) { segs.push(top.concat(der)); segs.push(izq.concat(abj)); } else { segs.push(izq.concat(top)); segs.push(abj.concat(der)); } break;
        }
      }
      res.push({ nivel: c, segmentos: segs });
      function f(p, q) { return (c - p) / (q - p); }
    });
    return res;
  }

  /* Une segmentos en polilíneas (para GeoJSON y para dibujar más limpio). */
  function unirSegmentos(segs) {
    var clave = function (x, y) { return Math.round(x * 1e6) + "," + Math.round(y * 1e6); };
    var porPunto = {}, usado = new Array(segs.length), lineas = [];
    segs.forEach(function (s, k) {
      [clave(s[0], s[1]), clave(s[2], s[3])].forEach(function (q) { (porPunto[q] = porPunto[q] || []).push(k); });
    });
    function siguiente(x, y, ex) {
      var l = porPunto[clave(x, y)] || [];
      for (var t = 0; t < l.length; t++) if (!usado[l[t]] && l[t] !== ex) return l[t];
      return -1;
    }
    for (var k = 0; k < segs.length; k++) {
      if (usado[k]) continue;
      usado[k] = true;
      var linea = [[segs[k][0], segs[k][1]], [segs[k][2], segs[k][3]]];
      [1, 0].forEach(function (lado) {
        while (true) {
          var extremo = lado ? linea[linea.length - 1] : linea[0];
          var s = siguiente(extremo[0], extremo[1], -1);
          if (s < 0) break;
          usado[s] = true;
          var sg = segs[s], otro = clave(sg[0], sg[1]) === clave(extremo[0], extremo[1]) ? [sg[2], sg[3]] : [sg[0], sg[1]];
          if (lado) linea.push(otro); else linea.unshift(otro);
        }
      });
      lineas.push(linea);
    }
    return lineas;
  }

  /* ---------------------------------------------------------------- incertidumbre */
  /* Muestrea los parámetros dentro de los rangos dados. rangos: {H:[min,max] (m s.n.m.), M:[min,max] (log-uniforme),
     phiMed:[min,max], phiSig:[min,max], K:[min,max] (log-uniforme), FTT:[min,max] (log-uniforme),
     vFactor:[min,max] (multiplica la rapidez del viento), dDir:[min,max] (° que se suman a la dirección)}. */
  function muestrear(base, perfil, rangos, rnd) {
    function u(r) { return r[0] + (r[1] - r[0]) * rnd(); }
    function lu(r) { return Math.exp(Math.log(r[0]) + (Math.log(r[1]) - Math.log(r[0])) * rnd()); }
    var p = Object.assign({}, base);
    if (rangos.H) p.H = u(rangos.H);
    if (rangos.M) p.M = lu(rangos.M);
    if (rangos.phiMed) p.phiMed = u(rangos.phiMed);
    if (rangos.phiSig) p.phiSig = u(rangos.phiSig);
    if (rangos.K) p.K = lu(rangos.K);
    if (rangos.FTT) p.FTT = lu(rangos.FTT);
    var f = rangos.vFactor ? u(rangos.vFactor) : 1, dd = rangos.dDir ? u(rangos.dDir) : 0;
    var pf = perfil.map(function (w) { return { z: w.z, v: w.v * f, dir: w.dir + dd }; });
    return { p: p, perfil: pf, vFactor: f, dDir: dd };
  }

  function percentil(ordenado, q) {
    if (!ordenado.length) return NaN;
    var h = (ordenado.length - 1) * q, lo = Math.floor(h), hi = Math.ceil(h);
    return ordenado[lo] + (ordenado[hi] - ordenado[lo]) * (h - lo);
  }

  /* Monte Carlo en sitios: devuelve, por sitio, las cargas de cada corrida y sus percentiles. */
  function monteCarloSitios(base, perfil, rangos, sitios, n, semilla, alAvanzar) {
    var rnd = azar(semilla), cargas = sitios.map(function () { return []; }), muestras = [];
    for (var k = 0; k < n; k++) {
      var s = muestrear(base, perfil, rangos, rnd);
      if (!(s.p.H > s.p.zv + 100)) s.p.H = s.p.zv + 100;
      var Tab = T.preparar(s.p, s.perfil);
      sitios.forEach(function (st, i) { cargas[i].push(T.carga(Tab, st.n, st.e, st.z)); });
      muestras.push(s);
      if (alAvanzar && (k % 5 === 4)) alAvanzar((k + 1) / n);
    }
    return {
      muestras: muestras,
      sitios: cargas.map(function (c) {
        var o = c.slice().sort(function (a, b) { return a - b; });
        return { cargas: c, p05: percentil(o, 0.05), p50: percentil(o, 0.5), p95: percentil(o, 0.95), media: c.reduce(function (a, b) { return a + b; }, 0) / c.length };
      })
    };
  }

  /* Monte Carlo en malla: probabilidad de que la carga supere un umbral (kg/m²). */
  function monteCarloMalla(base, perfil, rangos, lim, nx, ny, zp, umbralCarga, n, semilla, alAvanzar) {
    var rnd = azar(semilla), cuenta = new Float64Array(nx * ny);
    var de = (lim.eMax - lim.eMin) / (nx - 1), dn = (lim.nMax - lim.nMin) / (ny - 1);
    for (var k = 0; k < n; k++) {
      var s = muestrear(base, perfil, rangos, rnd);
      if (!(s.p.H > s.p.zv + 100)) s.p.H = s.p.zv + 100;
      var P = T.precomputar(T.preparar(s.p, s.perfil), zp);
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++)
        if (T.cargaRapida(P, lim.nMax - j * dn, lim.eMin + i * de) >= umbralCarga) cuenta[j * nx + i]++;
      if (alAvanzar) alAvanzar((k + 1) / n);
    }
    for (var q = 0; q < cuenta.length; q++) cuenta[q] /= n;
    return { nx: nx, ny: ny, lim: lim, v: cuenta, de: de, dn: dn };
  }

  /* ---------------------------------------------------------------- ajuste a datos de campo */
  /* Medidas de ajuste. obs y calc en kg/m². */
  function medidas(obs, calc) {
    var n = obs.length, chi = 0, se = 0, sl = 0, so = 0, mo = 0;
    for (var i = 0; i < n; i++) {
      var e = calc[i] - obs[i];
      chi += e * e / obs[i];
      se += e * e;
      var l = Math.log10(Math.max(calc[i], 1e-12) / obs[i]);
      sl += l * l;
      mo += obs[i];
    }
    mo /= n;
    for (i = 0; i < n; i++) so += (obs[i] - mo) * (obs[i] - mo);
    return { chi2: chi, rmse: Math.sqrt(se / n), rmsLog: Math.sqrt(sl / n), r2: so > 0 ? 1 - se / so : null };
  }

  /* Nelder-Mead sin restricciones (Lagarias et al., 1998: coeficientes estándar 1, 2, 0.5, 0.5). */
  function nelderMead(f, x0, paso, maxIt, tol) {
    var n = x0.length, s = [x0.slice()], fs = [f(x0)];
    for (var i = 0; i < n; i++) { var x = x0.slice(); x[i] += paso[i]; s.push(x); fs.push(f(x)); }
    var it = 0;
    function orden() {
      var idx = s.map(function (_, k) { return k; }).sort(function (a, b) { return fs[a] - fs[b]; });
      s = idx.map(function (k) { return s[k]; }); fs = idx.map(function (k) { return fs[k]; });
    }
    function comb(a, wa, b, wb) { return a.map(function (v, k) { return wa * v + wb * b[k]; }); }
    for (; it < maxIt; it++) {
      orden();
      if (Math.abs(fs[n] - fs[0]) <= tol * (Math.abs(fs[0]) + 1e-12)) break;
      var c = new Array(n).fill(0);
      for (i = 0; i < n; i++) for (var k = 0; k < n; k++) c[k] += s[i][k] / n;
      var xr = comb(c, 2, s[n], -1), fr = f(xr);
      if (fr < fs[0]) {
        var xe = comb(c, 3, s[n], -2), fe = f(xe);
        if (fe < fr) { s[n] = xe; fs[n] = fe; } else { s[n] = xr; fs[n] = fr; }
      } else if (fr < fs[n - 1]) { s[n] = xr; fs[n] = fr; }
      else {
        var afuera = fr < fs[n];
        var xc = afuera ? comb(c, 1.5, s[n], -0.5) : comb(c, 0.5, s[n], 0.5), fc = f(xc);
        if (fc < (afuera ? fr : fs[n])) { s[n] = xc; fs[n] = fc; }
        else for (i = 1; i <= n; i++) { s[i] = comb(s[0], 0.5, s[i], 0.5); fs[i] = f(s[i]); }
      }
    }
    orden();
    return { x: s[0], f: fs[0], iteraciones: it };
  }

  /* Parámetros que se pueden ajustar, con su transformación a un espacio sin límites. */
  var AJUSTABLES = {
    M: { nombre: "Masa total", log: true, min: 1e5, max: 1e14 },
    H: { nombre: "Altura de la columna", log: false, min: null, max: 45000 },
    phiMed: { nombre: "Mediana del tamaño", log: false, min: -6, max: 8 },
    phiSig: { nombre: "Desviación del tamaño", log: false, min: 0.3, max: 5 },
    K: { nombre: "Coeficiente de difusión", log: true, min: 0.1, max: 1e5 },
    FTT: { nombre: "Umbral de tiempo de caída", log: true, min: 1, max: 1e6 },
    alfa: { nombre: "α de la columna", log: true, min: 0.2, max: 20 },
    beta: { nombre: "β de la columna", log: true, min: 0.2, max: 20 },
    vFactor: { nombre: "Factor del viento", log: true, min: 0.01, max: 10 },
    dDir: { nombre: "Giro del viento", log: false, min: -180, max: 180 }
  };
  function aLibre(nombre, v, minH) {
    var a = AJUSTABLES[nombre], lo = a.min === null ? minH : a.min, hi = a.max;
    var t = a.log ? (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) : (v - lo) / (hi - lo);
    t = Math.min(Math.max(t, 1e-6), 1 - 1e-6);
    return Math.log(t / (1 - t));
  }
  function deLibre(nombre, u, minH) {
    var a = AJUSTABLES[nombre], lo = a.min === null ? minH : a.min, hi = a.max, t = 1 / (1 + Math.exp(-u));
    return a.log ? Math.exp(Math.log(lo) + t * (Math.log(hi) - Math.log(lo))) : lo + t * (hi - lo);
  }

  /* La carga es proporcional a la masa: factor de masa que minimiza cada criterio con lo demás fijo. */
  function escalaMasa(calc, obs, criterio) {
    var a = 0, b = 0;
    for (var i = 0; i < obs.length; i++) {
      if (criterio === "chi2") { a += calc[i]; b += calc[i] * calc[i] / obs[i]; }
      else if (criterio === "rmse") { a += calc[i] * obs[i]; b += calc[i] * calc[i]; }
      else { a += Math.log(obs[i] / Math.max(calc[i], 1e-12)); b++; }
    }
    return criterio === "chi2" || criterio === "rmse" ? a / b : Math.exp(a / b);
  }

  /* Ajusta los parámetros elegidos a los puntos {n, e, z, obs (kg/m²)}.
     criterio: "log" (cuadrados de log10 calc/obs), "chi2" (Tephra2) o "rmse". */
  function ajustar(base, perfil, puntos, libres, criterio, opciones) {
    opciones = opciones || {};
    var minH = base.zv + 500, evals = 0, giro = 0;
    var obs = puntos.map(function (q) { return q.obs; });
    function construir(u) {
      var p = Object.assign({}, base), vf = 1, dd = 0;
      libres.forEach(function (nm, k) {
        var v = deLibre(nm, u[k], minH);
        if (nm === "vFactor") vf = v; else if (nm === "dDir") dd = ((v + giro + 180) % 360 + 360) % 360 - 180; else p[nm] = v;
      });
      return { p: p, perfil: perfil.map(function (w) { return { z: w.z, v: w.v * vf, dir: w.dir + dd }; }), vFactor: vf, dDir: dd };
    }
    function calcular(c, rapido) {
      var Tab = T.preparar(rapido ? Object.assign({}, c.p, { nCol: Math.min(c.p.nCol, 20), nPart: Math.min(c.p.nPart, 20) }) : c.p, c.perfil);
      return puntos.map(function (q) { return T.carga(Tab, q.n, q.e, q.z); });
    }
    function desajuste(calc) {
      var s = 0;
      for (var i = 0; i < obs.length; i++) {
        if (criterio === "chi2") { var e = calc[i] - obs[i]; s += e * e / obs[i]; }
        else if (criterio === "rmse") { e = calc[i] - obs[i]; s += e * e; }
        else { var l = Math.log10(Math.max(calc[i], 1e-12) / obs[i]); s += l * l; }
      }
      return isFinite(s) ? s : 1e300;
    }
    function evaluar(u, rapido) {
      evals++;
      if (opciones.alAvanzar && evals % 20 === 0) opciones.alAvanzar(evals);
      return desajuste(calcular(construir(u), rapido));
    }
    function objetivo(u) { return evaluar(u, false); }
    function borrador(u) { return evaluar(u, true); }
    var x0 = libres.map(function (nm) {
      var v = nm === "vFactor" ? 1 : nm === "dDir" ? 0 : base[nm];
      return aLibre(nm, v, minH);
    });
    // Hay mínimos falsos: la pluma al otro lado con una masa enorme, o una difusión o un viento con los que la ceniza
    // no llega a los sitios lejanos. Antes de afinar se prueban, con una columna más gruesa, rumbos en todo el círculo,
    // varias difusiones y varios vientos, cada uno con la masa que mejor le va.
    var kM = libres.indexOf("M"), kD = libres.indexOf("dDir"), kK = libres.indexOf("K"), kV = libres.indexOf("vFactor");
    function probar(g, fk, fv) {
      giro = g;
      var x = x0.slice(), esc = 1;
      if (kK >= 0 && fk !== 1) x[kK] = aLibre("K", Math.min(5e4, Math.max(5, base.K * fk)), minH);
      if (kV >= 0 && fv !== 1) x[kV] = aLibre("vFactor", fv, minH);
      var c = construir(x), calc = calcular(c, true); evals++;
      if (kM >= 0) {
        esc = escalaMasa(calc, obs, criterio);
        esc = esc > 0 && isFinite(esc) ? Math.min(Math.max(esc, AJUSTABLES.M.min / c.p.M), AJUSTABLES.M.max / c.p.M) : 1;
        x[kM] = aLibre("M", c.p.M * esc, minH);
      }
      return { x: x, f: desajuste(calc.map(function (v) { return v * esc; })), g: g, k: fk, v: fv };
    }
    var rumbos = [0]; if (kD >= 0) for (var g = -165; g <= 180; g += 15) if (g) rumbos.push(g);
    var pruebas = [];
    rumbos.forEach(function (g) {
      (kK >= 0 ? [1, 0.25, 4, 16] : [1]).forEach(function (fk) { (kV >= 0 ? [1, 0.4, 2] : [1]).forEach(function (fv) { pruebas.push(probar(g, fk, fv)); }); });
    });
    // Una solución que necesita la masa máxima permitida es la pluma mirando a otro lado: solo vale si no hay otra.
    function masaTope(x) { return kM >= 0 && deLibre("M", x[kM], minH) > 0.5 * AJUSTABLES.M.max; }
    function gana(a, b) { var ta = masaTope(a.x), tb = masaTope(b.x); return ta === tb ? a.f - b.f : ta ? 1 : -1; }
    pruebas.sort(gana);
    var tope = opciones.maxIt || 400;
    function paso(r) { return libres.map(function (nm) { return (nm === "dDir" ? 0.25 : 1) * (r === 0 ? 0.6 : 0.3); }); }
    function afinar(x, g) {
      giro = g;
      var m = null;
      for (var r = 0; r < (opciones.reinicios || 3); r++) {
        var q = nelderMead(objetivo, m ? m.x : x, paso(r), tope, 1e-7);
        if (!m || q.f < m.f) m = { x: q.x, f: q.f, g: g };
      }
      return m;
    }
    // 1) Desde los valores escritos, con el rumbo que mejor les va.
    var directa = pruebas.filter(function (q) { return q.k === 1 && q.v === 1; })[0];
    var mejor = afinar(directa.x, directa.g);
    // 2) Desde los otros comienzos más prometedores, primero en borrador. Solo se afina el que promete ganar.
    var otras = [];
    pruebas.forEach(function (q) {
      if (q !== directa && otras.length < 4 && otras.every(function (s) { return Math.abs(s.g - q.g) >= 45 || s.k !== q.k || s.v !== q.v; })) otras.push(q);
    });
    otras = otras.map(function (q) {
      giro = q.g;
      var r = nelderMead(borrador, q.x, paso(0), tope, 1e-6);
      return { x: r.x, g: q.g, f: objetivo(r.x) };
    }).sort(gana);
    if (otras.length && (otras[0].f < mejor.f * 1.1 || masaTope(mejor.x))) { var m2 = afinar(otras[0].x, otras[0].g); if (gana(m2, mejor) < 0) mejor = m2; }
    giro = mejor.g;
    var c = construir(mejor.x), calc = calcular(c);
    return { p: c.p, perfil: c.perfil, vFactor: c.vFactor, dDir: c.dDir, calc: calc, medidas: medidas(obs, calc), evaluaciones: evals, objetivo: mejor.f };
  }

  /* Qué masas calzan casi igual de bien. Con la masa fija en cada valor se vuelven a ajustar la difusión, el tamaño de
     grano (mediana y desviación) y el viento, y se mira cuánto empeora el desajuste. Entran en el margen las masas cuyo
     desajuste no pasa de (1 + F/ν) veces el menor, con F de Fisher al 95 % (1 y ν grados de libertad).
     Los errores de sitios vecinos se parecen, así que ν cuenta un dato de cada tres. La altura escrita se da por cierta. */
  var F95 = [161.4, 18.51, 10.13, 7.71, 6.61, 5.99, 5.59, 5.32, 5.12, 4.96, 4.84, 4.75, 4.67, 4.6, 4.54, 4.49, 4.45, 4.41, 4.38, 4.35];
  function limiteMasa(n, libres) {
    var nu = Math.max(1, Math.round(n / 3) - 1);
    return 1 + (nu <= 20 ? F95[nu - 1] : 3.84 + 10.2 / nu) / nu;
  }
  function margenMasa(p, perfil, puntos, criterio, opciones) {
    opciones = opciones || {};
    var minH = p.zv + 500, NM = (opciones.libres || ["K", "phiMed", "phiSig", "vFactor", "dDir"]).slice(), eH = opciones.errorAltura || 0;
    // La altura entra como un rango: entre (1 − eH) y (1 + eH) veces la del ajuste, medida desde el cráter.
    var hLo = Math.max(minH, p.zv + (p.H - p.zv) * (1 - eH)), hHi = Math.min(AJUSTABLES.H.max, p.zv + (p.H - p.zv) * (1 + eH));
    if (eH > 0 && hHi > hLo) NM.push("H");
    function libre(nm, v) { if (nm !== "H") return aLibre(nm, v, minH); var t = Math.min(0.98, Math.max(0.02, (v - hLo) / (hHi - hLo))); return Math.log(t / (1 - t)); }
    function valor(nm, u) { return nm === "H" ? hLo + (hHi - hLo) / (1 + Math.exp(-u)) : deLibre(nm, u, minH); }
    var obs = puntos.map(function (q) { return q.obs; }), evals = 0;
    var q0 = Object.assign({}, p, { nCol: Math.min(p.nCol, 20), nPart: Math.min(p.nPart, 20) });
    function f(x, M) {
      if (opciones.alAvanzar && ++evals % 20 === 0) opciones.alAvanzar(evals);
      var q = Object.assign({}, q0, { M: M }), vf = 1, dd = 0;
      NM.forEach(function (nm, k) { var v = valor(nm, x[k]); if (nm === "vFactor") vf = v; else if (nm === "dDir") dd = v; else q[nm] = v; });
      var t = T.preparar(q, perfil.map(function (w) { return { z: w.z, v: w.v * vf, dir: w.dir + dd }; }));
      var s = 0;
      for (var i = 0; i < obs.length; i++) {
        var c = T.carga(t, puntos[i].n, puntos[i].e, puntos[i].z), e = criterio === "log" ? Math.log10(Math.max(c, 1e-12) / obs[i]) : c - obs[i];
        s += criterio === "chi2" ? e * e / obs[i] : e * e;
      }
      return isFinite(s) ? s : 1e300;
    }
    var pasos = opciones.pasos || 12, d = 0.25, tope = opciones.maxIt || 120, lista = [];
    var pasosNM = NM.map(function (nm) { return nm === "dDir" ? 0.1 : 0.4; }), conH = NM.indexOf("H") >= 0;
    function resolver(x, M, quieta) { // quieta: la altura se queda en la del ajuste
      var fin = quieta ? [x0[x0.length - 1]] : [];
      var r = nelderMead(function (u) { return f(u.concat(fin), M); }, quieta ? x.slice(0, -1) : x, quieta ? pasosNM.slice(0, -1) : pasosNM, tope, 1e-6);
      return { M: M, x: r.x.concat(fin), f: r.f };
    }
    var x0 = NM.map(function (nm) { return libre(nm, nm === "vFactor" ? 1 : nm === "dDir" ? 0 : p[nm]); });
    lista[pasos] = resolver(x0, p.M);
    var corte = 4 * limiteMasa(obs.length), fin = {};
    [1, -1].forEach(function (s) {
      for (var i = 1; i <= pasos; i++) {
        lista[pasos + s * i] = resolver(lista[pasos + s * (i - 1)].x, p.M * Math.pow(10, s * i * d));
        // Dos pasos seguidos muy por encima del corte: más lejos ya no hace falta mirar.
        if (i > 1 && lista[pasos + s * i].f > corte * lista[pasos].f && lista[pasos + s * (i - 1)].f > corte * lista[pasos].f) break;
      }
      fin[s] = Math.min(i, pasos);
      // De vuelta hacia el centro: arregla los pasos que se quedaron a medias.
      for (i = fin[s] - 1; i >= 0; i--) { var k = pasos + s * i, r = resolver(lista[k + s].x, lista[k].M); if (r.f < lista[k].f) lista[k] = r; }
    });
    // El simplex puede seguir un camino malo y dejar corto el margen. En el primer paso que se sale se prueban otros
    // tamaños de grano, del más grueso al más fino; si alguno calza, se sigue hacia afuera.
    var granos = [[-4, 3], [2, 0.6], [5, 4.5], [7.5, 3.5]], iMed = NM.indexOf("phiMed"), iSig = NM.indexOf("phiSig");
    function corteAhora() { return Math.min.apply(null, lista.filter(Boolean).map(function (q) { return q.f; })) * limiteMasa(obs.length); }
    if (iMed >= 0 && iSig >= 0) [1, -1].forEach(function (s) {
      for (var i = 1; i <= pasos; i++) {
        var k = pasos + s * i, dentro = lista[k - s], M = p.M * Math.pow(10, s * i * d);
        if (lista[k] && lista[k].f <= corteAhora()) continue;
        [null].concat(granos).forEach(function (g) {
          var x = dentro.x.slice();
          if (g) { x[iMed] = aLibre("phiMed", g[0], minH); x[iSig] = aLibre("phiSig", g[1], minH); }
          var r = resolver(x, M);
          if (!lista[k] || r.f < lista[k].f) lista[k] = r;
          // Con la altura quieta hay un parámetro menos y a veces llega más abajo. El rango nunca debe acortar el margen.
          if (conH) { r = resolver(x, M, true); if (r.f < lista[k].f) lista[k] = r; }
        });
        fin[s] = Math.max(fin[s], i);
        if (lista[k].f > corteAhora()) break;
      }
    });
    lista = lista.slice(pasos - fin[-1], pasos + fin[1] + 1);
    var min = Math.min.apply(null, lista.map(function (q) { return q.f; })), lim = min * limiteMasa(obs.length);
    // Se camina desde el mejor valor hacia afuera, para quedarse con el tramo que lo contiene.
    function borde(s) {
      var k = lista.findIndex(function (q) { return q.f === min; });
      while (lista[k + s] && lista[k + s].f <= lim) k += s;
      if (!lista[k + s]) return { M: lista[k].M, abierto: true };
      var a = lista[k + s], b = lista[k], t = (Math.log(lim) - Math.log(a.f)) / (Math.log(b.f) - Math.log(a.f));
      return { M: a.M * Math.pow(b.M / a.M, t), abierto: false };
    }
    var lo = borde(-1), hi = borde(1);
    return { lo: lo.M, hi: hi.M, abiertoLo: lo.abierto, abiertoHi: hi.abierto, altura: eH > 0 && hHi > hLo ? [hLo, hHi] : null, limite: lim / min, perfil: lista.map(function (q) { return { M: q.M, f: q.f / min }; }) };
  }

  var api = {
    RHO_DRE: RHO_DRE, caudalMastin: caudalMastin, alturaMastin: alturaMastin, masaMastin: masaMastin, cabeParaguas: cabeParaguas,
    azar: azar, limitesAuto: limitesAuto, malla: malla, masaEnMalla: masaEnMalla, masaEnRectangulo: masaEnRectangulo,
    isolineas: isolineas, unirSegmentos: unirSegmentos, muestrear: muestrear, percentil: percentil,
    monteCarloSitios: monteCarloSitios, monteCarloMalla: monteCarloMalla,
    medidas: medidas, nelderMead: nelderMead, AJUSTABLES: AJUSTABLES, ajustar: ajustar, margenMasa: margenMasa, limiteMasa: limiteMasa
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MODELO = api;
})(this);
