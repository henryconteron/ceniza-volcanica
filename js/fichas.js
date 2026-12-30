/* Preguntas, dibujos e informe de la caída de ceniza. Las piezas comunes (vistas, controles, informe) están en js/marco.js. */
/* global Marco, Ceniza, TEFRA, GEO, MODELO, COLORES, LECTURA, METODO */
(function () {
  "use strict";
  var B = Ceniza, M = Marco, D = M.D, sig = M.sig, esc = M.esc;
  var COLOR = { volcan: "#8be0b4", erupcion: "#ffa98f", viento: "#8fd4f5", ceniza: "#d5c3ea", sitio: "#ffd166", medido: "#f6b3d0" };
  var GRANOS = [["-1", "Grueso"], ["2", "Medio"], ["4", "Fino"]], UM = { cm: "cm", mm: "mm", kgm2: "kg/m²" };
  function S() { return B.estado(); }
  function hay() { return Object.keys(S().puesto).length > 0 || S().ajuste.texto.trim() !== ""; }
  function ej() { return S().ejemplo ? "Caso publicado" : S().caso ? "Ejemplo modificado" : hay() ? false : "Escenario de partida"; }
  function km(m) { return m / 1000; }
  function giro(a) { return ((a % 360) + 360) % 360; }
  function parejo() { var v = S().viento; return v.every(function (w) { return Math.abs(w.v - v[0].v) < 0.01 && Math.abs(w.dir - v[0].dir) < 0.1; }); }
  var nivel = 0;
  function niv() { nivel = Math.max(0, Math.min(nivel, S().viento.length - 1)); return S().viento[nivel]; }
  // Viento que toca la parte alta de la columna: el del nivel más cercano a su tope.
  function arriba() { var s = S(); return s.viento.reduce(function (a, w) { return Math.abs(w.z - s.H) < Math.abs(a.z - s.H) ? w : a; }, s.viento[0]); }
  function partes(t) { var p = String(t).split(" "); return p.length === 2 ? p : [t, ""]; }
  function cifra(m) { var a = 0; for (var k = 0; k < m.v.length; k++) a = Math.max(a, m.v[k]); return a; }

  // ---------------------------------------------------------------- dibujos
  function cerro(x, y, a, h, u, c) { var g = D.forma([[x - a, y], [x - a * 0.16, y - h], [x - a * 0.07, y - h * 0.94], [x + a * 0.07, y - h * 0.95], [x + a * 0.16, y - h], [x + a, y]], c || "#a5562f", D.borde(u * 0.2)); return g; }
  /* Los volcanes de la lista, de norte a sur, con su cota. */
  function fila(o, lista, elegido) {
    var u = o.letra, l = lista.slice().sort(function (a, b) { return b.lat - a.lat; }), base = o.h * 0.86, tope = o.h * (o.sinTexto ? 0.2 : 0.3), n = l.length, k = (base - tope) / 6400, X = function (i) { return o.w * (0.07 + 0.86 * (n > 1 ? i / (n - 1) : 0.5)); }, g = D.rect(0, 0, o.w, o.h, "#dff1fb"), sel = -1, a = o.w / Math.max(n, 6) * 1.15;
    l.forEach(function (v, i) { if (v.nombre === elegido) sel = i; });
    l.forEach(function (v, i) { if (i !== sel) g += D.forma([[X(i) - a, base], [X(i) - a * 0.1, base - v.cota * k], [X(i) + a * 0.1, base - v.cota * k], [X(i) + a, base]], i % 2 ? "#9db8a5" : "#b3cbb9", "stroke='#fff' stroke-width='" + D.n(u * 0.12) + "'"); });
    g += D.rect(0, base, o.w, o.h - base, "#8fbf72") + D.trazo([[0, base], [o.w, base]], D.tinta, u * 0.2);
    if (sel >= 0) { var x = X(sel), y = base - l[sel].cota * k; g += cerro(x, base, a * 1.15, base - y, u) + D.circ(x, y - u * 0.7, u * 0.5, "#fff", "opacity='.9'") + D.circ(x + u * 0.7, y - u * 1.3, u * 0.66, "#fff", "opacity='.9'"); if (!o.sinTexto) g += D.placa(x, y - u * 2.5, u, l[sel].nombre, o); }
    if (!o.sinTexto) g += D.letra(u * 0.8, base + u * 1.15, u * 0.85, "Norte", { a: "start" }) + D.letra(o.w - u * 0.8, base + u * 1.15, u * 0.85, "Sur", { a: "end" });
    return D.svg(o, g, "Volcanes del Ecuador de norte a sur, con su altura");
  }
  /* Columna a escala vertical: cráter, tope y alturas en km sobre el mar. */
  function columna(o, q) {
    var u = o.letra, top = Math.max(q.H * 1.16, q.zv + 3000), Y = function (z) { return o.h - z / top * o.h * 0.98; }, cx = o.w * 0.5, yc = Y(q.zv), yt = Y(q.H), g = D.rect(0, 0, o.w, o.h, "#cfeafa"), r = Math.max(u * 0.7, (yc - yt) * 0.085), paso = [1, 2, 5, 10, 20].filter(function (p) { return p * 1000 / top * o.h > u * 2.1; })[0] || 20, z;
    for (z = paso; z * 1000 < top * 0.98; z += paso) g += D.trazo([[0, Y(z * 1000)], [o.w, Y(z * 1000)]], "#fff", u * 0.12);
    var W = Math.min(o.w * 0.34, Math.max(u * 4, (yc - yt) * 0.62)), C = "#8d8596", b = D.borde(u * 0.22), i, t, bolas = [];
    // Nube: tallo que se abre hacia arriba y paraguas en el tope.
    for (i = 0; i <= 9; i++) { t = i / 9; bolas.push([cx + Math.sin(i * 2.4) * r * 0.4, yc - (yc - yt) * 0.78 * t, r * (0.75 + 0.9 * t)]); }
    for (i = -3; i <= 3; i++) bolas.push([cx + i / 3 * W, yt + r * (1.35 + 0.18 * i * i * 0.5), r * (1.75 - 0.16 * Math.abs(i))]);
    bolas.forEach(function (p) { g += D.circ(p[0], p[1], p[2], C, b); }); bolas.forEach(function (p) { g += D.circ(p[0], p[1], p[2], C); }); bolas.forEach(function (p, j) { if (j % 2) g += D.circ(p[0] - p[2] * 0.2, p[1] - p[2] * 0.25, p[2] * 0.5, "#a9a2b3"); });
    var an = Math.max(o.w * 0.3, u * 6); g += cerro(cx, o.h + u, an, o.h + u - yc, u) + D.rect(0, o.h - u * 0.35, o.w, u * 0.5, "#8fbf72");
    if (!o.sinTexto) { for (z = paso; z * 1000 < top * 0.98; z += paso) g += D.letra(u * 0.6, Y(z * 1000) + u * 0.32, u * 0.85, z + " km", { a: "start" }); var x = Math.min(o.w - u * 1.6, cx + W + r * 2.6); g += D.cota(x, yc, x, yt, u * 0.95, sig(km(q.H - q.zv)) + " km", o); }
    return D.svg(o, g, "Columna de erupción con su altura en kilómetros sobre el mar");
  }
  /* Rosa vista desde arriba: cada flecha es el viento de una altura y va hacia donde lleva la ceniza. */
  function rosa(o, v, sel) {
    var u = o.letra, R = Math.min(o.w, o.h) * 0.5 - u * (o.sinTexto ? 0.8 : 1.7), cx = o.w / 2, cy = o.h / 2, mx = Math.max.apply(null, v.map(function (w) { return w.v; }).concat([1])), g = D.rect(0, 0, o.w, o.h, "#dff1fb"), l = v.slice();
    [1, 0.5].forEach(function (f) { g += D.circ(cx, cy, R * f, f === 1 ? "#fff" : "none", "stroke='#a9cfe4' stroke-width='" + D.n(u * 0.14) + "'"); }); g += D.trazo([[cx, cy - R], [cx, cy + R]], "#a9cfe4", u * 0.12) + D.trazo([[cx - R, cy], [cx + R, cy]], "#a9cfe4", u * 0.12);
    if (parejos(l)) l = [l[0]];
    l.forEach(function (w, i) { // De abajo (claro) hacia arriba (oscuro).
      var a = w.dir * Math.PI / 180, L = R * w.v / mx, X = Math.sin(a), Y = -Math.cos(a), t = Math.min(L * 0.5, u * 1.5), q = [cx + X * L, cy + Y * L], e = [q[0] - X * t, q[1] - Y * t], c = l.length === 1 ? "#2b6fd6" : ["#8ec5ea", "#4f97d8", "#2b6fd6", "#1f4a9c", "#1c1a3a"][Math.round(4 * i / (l.length - 1))], gr = u * (i === sel && l.length > 1 ? 0.75 : 0.45);
      if (L < u * 0.4) { g += D.circ(cx, cy, u * 0.3, c); return; }
      g += D.trazo([[cx, cy], e], c, gr) + D.forma([q, [e[0] - Y * t * 0.5, e[1] + X * t * 0.5], [e[0] + Y * t * 0.5, e[1] - X * t * 0.5]], c, "stroke='" + c + "' stroke-width='" + D.n(u * 0.2) + "' stroke-linejoin='round'");
    });
    g += D.forma([[cx - u, cy + u * 0.8], [cx, cy - u], [cx + u, cy + u * 0.8]], "#e0452f", D.borde(u * 0.18));
    if (!o.sinTexto) { [["N", 0, -1], ["E", 1, 0], ["S", 0, 1], ["O", -1, 0]].forEach(function (p) { g += D.letra(cx + p[1] * (R + u * 0.85), cy + p[2] * (R + u * 0.85) + u * 0.33, u, p[0]); }); var w = l.length > 1 ? l[Math.max(0, sel)] : l[0], an = w.dir * Math.PI / 180, f = R * w.v / mx; g += D.placa(cx + Math.sin(an) * f * 0.55, cy - Math.cos(an) * f * 0.55 + (Math.abs(Math.cos(an)) < 0.6 ? -u * 1.1 : 0), u * 0.95, sig(w.v) + " m/s", o); }
    return D.svg(o, g, "Vista desde arriba: hacia dónde lleva el viento la ceniza");
  }
  function parejos(v) { return v.every(function (w) { return Math.abs(w.v - v[0].v) < 0.01 && Math.abs(w.dir - v[0].dir) < 0.1; }); }

  // Mapa de la ceniza, dibujado aquí con la misma malla del cálculo y sin fondo externo.
  var memo = {};
  function imagen(m, rho, corte) {
    var f = 2, nx = (m.nx - 1) * f + 1, ny = (m.ny - 1) * f + 1, cv = document.createElement("canvas"); cv.width = nx; cv.height = ny; var c = cv.getContext("2d"), d = c.createImageData(nx, ny), us = {};
    var L = function (i, j) { return Math.log(Math.max(1e-12, m.v[j * m.nx + i] / rho * 1000)); };
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var a = Math.min(m.nx - 2, Math.floor(i / f)), b = Math.min(m.ny - 2, Math.floor(j / f)), s = i / f - a, t = j / f - b, z = Math.exp((L(a, b) * (1 - s) + L(a + 1, b) * s) * (1 - t) + (L(a, b + 1) * (1 - s) + L(a + 1, b + 1) * s) * t), k = z < corte ? -1 : COLORES.clase(COLORES.ESPESOR, z); if (k < 0) continue; us[k] = 1; var q = COLORES.ESPESOR.colores[k], p = 4 * (j * nx + i); d.data[p] = q[0]; d.data[p + 1] = q[1]; d.data[p + 2] = q[2]; d.data[p + 3] = 255; }
    c.putImageData(d, 0, 0); return { url: cv.toDataURL(), usadas: Object.keys(us).map(Number) };
  }
  function img(R, rho) { var c = S().ext + "|" + R.p.H + "|" + R.masaMalla + "|" + rho + "|" + R.lim.eMin + "|" + R.malla.v[Math.floor(R.malla.v.length / 2)]; if (!memo[c]) { memo = {}; memo[c] = imagen(R.malla, rho, S().ext); } return memo[c]; }
  /* q: { malla, im, sitios: [{ nombre, e, n (km), sel }], puntos: [{ e, n, c }] } */
  function mapa(o, q) {
    var u = o.letra, m = q.malla, l = m.lim, a = [l.eMin / 1000, l.eMax / 1000, l.nMin / 1000, l.nMax / 1000], k, X, Y, g = D.rect(0, 0, o.w, o.h, "#e4efd9");
    if (q.puntos) q.puntos.forEach(function (p) { a = [Math.min(a[0], p.e), Math.max(a[1], p.e), Math.min(a[2], p.n), Math.max(a[3], p.n)]; });
    var mg = 0.05 * Math.max(a[1] - a[0], a[3] - a[2]); a = [Math.min(a[0], -mg), Math.max(a[1], mg), Math.min(a[2], -mg), Math.max(a[3], mg)];
    k = Math.min(o.w / (a[1] - a[0]), o.h / (a[3] - a[2])); if (o.sinTexto) k = Math.max(o.w / (a[1] - a[0]), k); X = function (e) { return (e - (a[0] + a[1]) / 2) * k + o.w / 2; }; Y = function (n) { return o.h / 2 - (n - (a[2] + a[3]) / 2) * k; };
    var de = m.de / 2000, dn = m.dn / 2000; g += "<image href='" + q.im.url + "' x='" + D.n(X(l.eMin / 1000 - de * 0.5)) + "' y='" + D.n(Y(l.nMax / 1000 + dn * 0.5)) + "' width='" + D.n((l.eMax - l.eMin) / 1000 * k + de * k) + "' height='" + D.n((l.nMax - l.nMin) / 1000 * k + dn * k) + "' preserveAspectRatio='none'/>";
    (q.puntos || []).forEach(function (p) { g += D.circ(X(p.e), Y(p.n), u * 0.36, p.c || "#fff", D.borde(u * 0.13)); });
    var ocup = [[X(0) - u, Y(0) - u, X(0) + u, Y(0) + u], [0, o.h - u * 2.4, u * 9, o.h], [o.w - u * 2.6, 0, o.w, u * 3]], libre = function (r) { return r[0] > 2 && r[2] < o.w - 2 && r[1] > 2 && r[3] < o.h - 2 && !ocup.some(function (z) { return r[0] < z[2] && r[2] > z[0] && r[1] < z[3] && r[3] > z[1]; }); }, rot = "";
    (q.sitios || []).slice().sort(function (z, w) { return (w.sel ? 1 : 0) - (z.sel ? 1 : 0); }).forEach(function (s) {
      var x = X(s.e), y = Y(s.n); if (x < 0 || y < 0 || x > o.w || y > o.h) return; g += D.circ(x, y, u * (s.sel ? 0.5 : 0.3), s.sel ? "#ffcf3f" : "#fff", D.borde(u * 0.15)); if (o.sinTexto) return;
      var an = D.ancho(s.nombre, u * 0.88), r = [[x + u * 0.6, "start", x + u * 0.5, x + u * 0.7 + an], [x - u * 0.6, "end", x - u * 0.7 - an, x - u * 0.5]].map(function (z) { return { x: z[0], a: z[1], c: [z[2], y - u * 0.7, z[3], y + u * 0.6] }; }).filter(function (z) { return libre(z.c); })[0]; if (!r) return; ocup.push(r.c); rot += D.letra(r.x, y + u * 0.3, u * 0.88, s.nombre, { a: r.a });
    });
    g += D.forma([[X(0) - u * 0.85, Y(0) + u * 0.65], [X(0), Y(0) - u * 0.85], [X(0) + u * 0.85, Y(0) + u * 0.65]], "#e0452f", D.borde(u * 0.18)) + rot;
    if (!o.sinTexto) { var paso = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter(function (v) { return v * k < u * 7; }).pop() || 1, y = o.h - u * 0.7; g += D.trazo([[u, y], [u + paso * k, y]], "#fff", u * 0.6) + D.trazo([[u, y], [u + paso * k, y]], D.tinta, u * 0.26) + D.letra(u + paso * k / 2, y - u * 0.5, u * 0.88, paso + " km") + D.letra(o.w - u * 1.2, u * 1.5, u, "N") + D.trazo([[o.w - u * 1.2, u * 2.9], [o.w - u * 1.2, u * 1.9]], D.tinta, u * 0.2); }
    return D.svg(o, g, "Mapa del espesor de ceniza alrededor del volcán");
  }
  function sitiosKm() { var P = B.proyeccion(); return S().sitios.map(function (s, i) { var q = P.aKm(s.lon, s.lat); return { nombre: s.nombre, e: q[0], n: q[1], sel: i === S().sel && !!S().puesto.sitio }; }); }
  function deEstado(o, mas) { var R = B.malla(); if (!R) return D.svg(o, D.rect(0, 0, o.w, o.h, "#e4efd9") + D.letra(o.w / 2, o.h / 2, o.letra * 1.2, "Calculando…"), "Calculando"); return mapa(o, Object.assign({ malla: R.malla, im: img(R, S().rhoDep), sitios: sitiosKm() }, mas)); }
  function leyenda() { var R = B.malla(); if (!R) return ""; var us = img(R, S().rhoDep).usadas.sort(function (a, b) { return b - a; }), E = COLORES.ESPESOR; return "<div class='inf-leyenda'>" + us.map(function (i) { return "<span><i style='background:" + COLORES.rgb(E.colores[i]) + "'></i>" + (i === us[us.length - 1] ? "desde " : "") + COLORES.etiqueta(E.niveles[i], "mm") + "</span>"; }).join("") + "</div>"; }

  /* Capa de ceniza junto a una regla, a escala. */
  function capa(o, mm) {
    var u = o.letra, piso = o.h * 0.82, H = piso - u * (o.sinTexto ? 1.4 : 2.6), op = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000], tot = op.filter(function (v) { return v >= mm * 1.25; })[0] || mm * 1.3, k = H / tot, h = mm * k, g = D.rect(0, 0, o.w, o.h, "#dff1fb"), p = [], i, n = 40, cm = tot >= 20;
    g += D.rect(0, piso, o.w, o.h - piso, "#8a5a3b") + D.rect(0, piso, o.w, u * 0.4, "#6fae55");
    if (h > 0.5) { for (i = 0; i <= n; i++) p.push([o.w * i / n, piso - h + Math.sin(i * 1.7) * Math.min(u * 0.12, h * 0.08)]); g += D.forma(p.concat([[o.w, piso], [0, piso]]), "#a39bab") + D.trazo(p, D.tinta, u * 0.2); for (i = 0; i < 46; i++) { var x = (i * 0.6180 % 1) * o.w, y = piso - (i * 0.7548 % 1) * h * 0.86; if (h > u) g += D.circ(x, y, u * 0.11, i % 3 ? "#7d7488" : "#c9c2d2"); } }
    var rx = o.w * (o.sinTexto ? 0.64 : 0.62), rw = u * 3.1; g += D.rect(rx, piso - H, rw, H, "#ffe08a", D.borde(u * 0.2) + " rx='" + D.n(u * 0.25) + "'"); for (i = 0; i <= 10; i++) { var yy = piso - H * i / 10; if (i && i < 10) g += D.trazo([[rx, yy], [rx + rw * (i % 5 ? 0.28 : 0.5), yy]], D.tinta, u * 0.13); if (!o.sinTexto && (i === 5 || i === 10)) g += D.letra(rx + rw + u * 0.4, yy + u * (i === 10 ? 0.7 : 0.33), u * 0.95, sig(tot * i / 10 / (cm ? 10 : 1)) + (cm ? " cm" : " mm"), { a: "start" }); }
    if (!o.sinTexto && h > 0.5) g += D.placa(o.w * 0.3, piso - h - u * 0.9, u, B.espesorTxt(mm), o); return D.svg(o, g, "Capa de ceniza junto a una regla: " + B.espesorTxt(mm));
  }
  /* Lo medido contra lo calculado, en escala logarítmica. */
  function cruce(o, q) {
    var u = o.letra, v = [].concat.apply([], q.map(function (p) { return [p.obs, p.cal]; })).filter(function (x) { return x > 0; }), lo = Math.floor(Math.log10(Math.min.apply(null, v))), hi = Math.ceil(Math.log10(Math.max.apply(null, v))); lo = Math.max(lo, hi - 5); if (hi <= lo) hi = lo + 1;
    var L = Math.min(o.w - u * (o.sinTexto ? 2 : 7), o.h - u * (o.sinTexto ? 2 : 3.6)), x0 = (o.w - L) / 2 + (o.sinTexto ? 0 : u * 1.6), y0 = o.sinTexto ? o.h - u : o.h - u * 2.7, k = L / (hi - lo), X = function (a) { return x0 + (Math.log10(a) - lo) * k; }, Y = function (a) { return y0 - (Math.log10(a) - lo) * k; }, g = D.rect(0, 0, o.w, o.h, "#fdeef5") + D.rect(x0, y0 - L, L, L, "#fff"), i;
    for (i = lo; i <= hi; i++) { g += D.trazo([[x0 + (i - lo) * k, y0], [x0 + (i - lo) * k, y0 - L]], "#eed3e0", u * 0.1) + D.trazo([[x0, y0 - (i - lo) * k], [x0 + L, y0 - (i - lo) * k]], "#eed3e0", u * 0.1); if (!o.sinTexto && (hi - lo < 4 || (i - lo) % 2 === 0)) g += D.letra(x0 + (i - lo) * k, y0 + u * 1.05, u * 0.8, String(+Math.pow(10, i).toPrecision(1)), { halo: "#fdeef5" }) + D.letra(x0 - u * 0.4, y0 - (i - lo) * k + u * 0.3, u * 0.8, String(+Math.pow(10, i).toPrecision(1)), { a: "end", halo: "#fdeef5" }); }
    g += D.trazo([[x0, y0], [x0 + L, y0 - L]], "#e0452f", u * 0.28, "stroke-dasharray='" + D.n(u * 0.7) + " " + D.n(u * 0.6) + "'") + D.trazo([[x0, y0 - L], [x0, y0], [x0 + L, y0]], D.tinta, u * 0.2);
    q.forEach(function (p) { if (!(p.obs > 0)) return; var c = Math.max(p.cal, Math.pow(10, lo)); g += D.circ(Math.max(x0, X(p.obs)), Math.max(y0 - L, Y(c)), u * 0.42, "#8a3f86", "stroke='#fff' stroke-width='" + D.n(u * 0.12) + "'"); });
    if (!o.sinTexto) g += D.letra(x0 + L / 2, y0 + u * 2.25, u * 0.9, "medido (" + q.u + ")", { halo: "#fdeef5" }) + "<g transform='translate(" + D.n(x0 - u * 3.6) + " " + D.n(y0 - L / 2) + ") rotate(-90)'>" + D.letra(0, 0, u * 0.9, "calculado", { halo: "#fdeef5" }) + "</g>";
    return D.svg(o, g, "Espesor calculado contra medido");
  }

  // ---------------------------------------------------------------- cuentas de apoyo
  var mc = null;
  function comparado() {
    var d = B.datos(), s = S(); if (!d || !d.length) return null;
    var c = JSON.stringify([B.params(), B.perfil(), s.lon, s.lat, s.rhoDep, s.ajuste.medida]);
    if (mc && mc.c === c && mc.d === d) return mc.q;
    var f = s.ajuste.medida === "cm" ? 100 / s.rhoDep : s.ajuste.medida === "mm" ? 1000 / s.rhoDep : 1, T; try { T = TEFRA.preparar(B.params(), B.perfil()); } catch (e) { return null; }
    var q = d.map(function (p) { var z = TEFRA.carga(T, p.n, p.e, p.z); return { e: p.e / 1000, n: p.n / 1000, obs: p.obs * f, cal: z * f, nombre: p.nombre }; }), l = q.filter(function (p) { return p.obs > 0 && p.cal > 0; }).map(function (p) { return Math.log10(p.cal / p.obs); });
    q.u = UM[s.ajuste.medida]; q.factor = l.length ? Math.pow(10, Math.sqrt(l.reduce(function (a, x) { return a + x * x; }, 0) / l.length)) : NaN; q.sesgo = l.length ? Math.pow(10, l.reduce(function (a, x) { return a + x; }, 0) / l.length) : NaN; q.cero = q.length - l.length; mc = { c: c, d: d, q: q }; return q;
  }
  function elSitio() { var s = S(), i = Math.max(0, Math.min(s.sel || 0, s.sitios.length - 1)), c = B.cargas(); if (c && !s.puesto.sitio) c.forEach(function (x, j) { if (x > c[i]) i = j; }); // si no eligió, el de más ceniza
     return s.sitios.length && c ? { s: s.sitios[i], i: i, mm: B.mm(c[i]), carga: c[i], d: B.distancia(s.sitios[i]) } : null; }
  // Wilson, Jenkins y Stewart (2015).
  function efecto(mm) { return mm < 0.001 ? "Prácticamente no llega ceniza." : mm < 1 ? "Puede dañar cultivos y pastos." : mm < 10 ? "Puede afectar a personas vulnerables, los cultivos, los vuelos y los servicios." : mm < 100 ? "Afecta la vida diaria, los cultivos y los servicios. El daño a los edificios es poco probable." : "Pueden colapsar techos livianos, de gran luz y poca pendiente."; }
  function prob() { var r = B.mc(), e = elSitio(); if (!r || !e || !r.sitios[e.i]) return null; var z = r.sitios[e.i], n = z.cargas.length; return { a: B.mm(z.p05), b: B.mm(z.p95), n: n, p: z.cargas.filter(function (c) { return B.mm(c) >= S().unc.umbral; }).length / n }; }
  function ajusteTxt() { var a = B.ajuste(); return a ? "Ajustado: " + S().ajuste.libres.map(function (k) { return MODELO.AJUSTABLES[k].nombre.toLowerCase() + (k === "M" ? " " + B.cient(a.p.M) + " kg" : k === "H" ? " " + sig(km(a.p.H)) + " km" : ""); }).join(", ") + "." + (S().ajuste.libres.indexOf("M") < 0 ? "" : B.margen() ? " Calzan casi igual masas " + (B.margen().rango === "cualquiera" ? "de casi cualquier valor" : B.margen().rango) + ". " + B.margen().juicio + (B.margen().paraguas ? " " + B.margen().paraguas : "") : a.margen === undefined ? " Buscando qué otras masas calzan…" : "") : ""; }

  // Para la tarjeta del inicio: un caso fijo y liviano.
  var muestra = null;
  function deMuestra() { if (muestra) return muestra; var p = Object.assign({}, B.params(), { zv: 4000, H: 16000, M: 6e10, phiMed: 2, phiSig: 2, nCol: 14, nPart: 14 }), pf = [{ z: 0, v: 9, dir: 258 }, { z: 30000, v: 9, dir: 258 }], T = TEFRA.preparar(p, pf), l = MODELO.limitesAuto(T, 2800, 0.1, 750), m = MODELO.malla(T, l, 70, 44, 2800); return (muestra = { malla: m, im: imagen(m, 1000, 0.1) }); }

  var F = {
    volcan: {
      nombre: "El volcán", da: "De dónde sale la ceniza", panel: "volcan", banda: "Volcán, posición y cota del centro de emisión, y casos publicados.",
      pregunta: function () { return "¿Qué volcán?"; },
      estado: function () { return { hay: !!S().puesto.volcan, texto: S().volcan || "Posición propia", falta: "De partida" }; },
      datos: function () { var s = S(), c = ["Cotopaxi", "Tungurahua", "Reventador", "Sangay", "Guagua Pichincha"].filter(function (n) { return B.volcanes().some(function (v) { return v.nombre === n; }); }); return (c.length ? M.chips("v", c.map(function (n) { return [n, n]; }), s.volcan, "Elige uno") : "") + M.lista("v", "O busca otro", [["", "Posición propia"]].concat(B.volcanes().map(function (v) { return [v.nombre, v.nombre + " (" + v.cota + " m)"]; })), s.volcan) + "<div>" + M.et("Dónde está la boca") + M.dos(M.campo("lat", "Latitud", s.lat, "°"), M.campo("lon", "Longitud", s.lon, "°")) + "</div>" + M.campo("zv", "Altura sobre el mar", s.zv, "m") + "<div>" + M.et("O abre una erupción publicada") + M.filas("caso", [["reventador2002", "Reventador", "2002"], ["tungurahua2006", "Tungurahua", "2006"], ["pululahua", "Pululahua", "hace 2450 años"]], s.ejemplo) + "</div>"; },
      escena: function (o) { var s = S(), l = B.volcanes(); if (!l.some(function (v) { return v.nombre === s.volcan; })) l = l.concat([{ nombre: "Tu volcán", lat: s.lat, cota: s.zv }]); return fila(o, l, l.some(function (v) { return v.nombre === s.volcan; }) ? s.volcan : "Tu volcán"); }, ejemplo: ej, ejArriba: true,
      resultado: function () { var s = S(), k = s.ejemplo && B.EJEMPLOS[s.ejemplo]; return { tit: "La ceniza sale de", valor: esc(s.volcan || "Tu volcán"), nota: "A " + s.zv + " m sobre el mar." + (s.volcan ? " Posición y cota del Global Volcanism Program." : ""), aviso: k ? "Caso publicado. En Más detalle dice qué valores salen de la publicación y cuáles son supuestos." : hay() ? "" : "Es un escenario de partida. Elige tu volcán." }; },
      acciones: {
        v: function (n) { if (n) B.elegirVolcan(n); else B.cambiar("volcan", function (s) { s.volcan = ""; }); }, caso: function (k) { B.abrirCaso(k); },
        lat: function (t) { return pos("lat", t, -90, 90); }, lon: function (t) { return pos("lon", t, -180, 180); }, zv: function (t) { return pos("zv", t, 0, 7000); }
      },
      arte: function (o) { return fila(o, [[4100, 3], [3246, 2.4], [5790, 2], [3562, 1.5], [4784, 1], [5753, 0.5], [5911, 0], [3914, -0.5], [6310, -1], [5023, -1.5], [3400, -2], [5286, -2.5]].map(function (z, i) { return { nombre: String(i), cota: z[0], lat: z[1] }; }), "6"); }
    },
    erupcion: {
      nombre: "La erupción", da: "Qué tan alta y cuánta ceniza", panel: "erupcion", banda: "Columna, cantidad emitida, tamaño de grano y parámetros del modelo.",
      pregunta: function () { return "¿Qué tan grande?"; },
      estado: function () { var p = S().puesto; return { hay: !!(p.H || p.masa || p.grano), texto: "Columna hasta " + sig(km(S().H)) + " km", falta: "De partida" }; },
      datos: function () { var s = S(), g = GRANOS.map(function (z) { return +z[0]; }).indexOf(s.phiMed); return M.control("H") + M.chips("modo", [["mastin", "Cuánto duró"], ["volumen", "El volumen"], ["masa", "La masa"]], s.modo, "Qué conoces") + M.control(s.modo === "mastin" ? "dur" : s.modo === "volumen" ? "V" : "M") + M.chips("grano", GRANOS, g >= 0 ? GRANOS[g][0] : "", "Tamaño de la ceniza") + M.pista("La mitad de la masa es de granos mayores que " + B.diametroTxt(s.phiMed) + "."); },
      escena: function (o) { return columna(o, { H: S().H, zv: S().zv }); }, ejemplo: ej,
      resultado: function () { var s = S(), m = B.masa(), hs = km(s.H - s.zv), q = MODELO.caudalMastin(hs) * MODELO.RHO_DRE, km3 = m / s.rhoDep / 1e9; return { tit: "Sale en total", valor: B.cient(m).replace(/10([⁻⁰¹²³⁴-⁹]+)$/, function (t, e) { return "10<sup>" + e.split("").map(function (z) { return z === "⁻" ? "−" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(z); }).join("") + "</sup>"; }), u: "kg", nota: "Son " + (km3 >= 0.01 ? sig(km3) + " km³" : sig(km3 * 1000) + " millones de m³") + " de depósito. La columna sube " + sig(hs) + " km sobre el cráter." + (s.modo !== "mastin" ? " A esa altura tardaría " + B.duracionTxt(m / q) + " en salir." : ""), aviso: hs < 2 ? "Columna baja: el viento la dobla y este modelo no lo representa." : hay() ? "" : "Son valores de partida. Cámbialos por los de tu erupción." }; },
      acciones: { modo: function (v) { var m = B.masa(); B.cambiar("masa", function (s) { if (v === "masa") s.M = +m.toPrecision(2); if (v === "volumen") s.V = +(m / s.rhoDep / 1e9).toPrecision(2); s.modo = v; }); }, grano: function (v) { B.cambiar("grano", function (s) { s.phiMed = +v; }); } },
      arte: function (o) { return columna(o, { H: 17000, zv: 5000 }); }
    },
    viento: {
      nombre: "El viento", da: "Hacia dónde lleva la ceniza", panel: "viento", banda: "Perfil por alturas y viento del modelo GFS.",
      pregunta: function () { return "¿Hacia dónde sopla?"; },
      estado: function () { var w = arriba(); return { hay: !!S().puesto.viento, texto: "Hacia el " + B.rumboTxt(w.dir) + ", " + sig(w.v) + " m/s", falta: "De partida" }; },
      datos: function () {
        var s = S(), p = parejo(), w = niv();
        return (p ? "" : M.pestanas("niv", s.viento.map(function (z) { return sig(km(z.z)) + " km"; }), nivel, ["mas", "Otra altura"], s.viento.length > 1 ? ["quitar", "Quitar"] : null) + M.campo("z", "A qué altura", w.z, "m")) + M.control("dir") + M.control("vel") + (p ? M.accion("cambia", "El viento cambia con la altura") : M.accion("igual", "Poner este viento en toda la altura")) + M.accion("traer", "Traer el viento de ahora") + M.pista(s.vientoFuente ? esc(s.vientoFuente) + ". Open-Meteo (CC BY 4.0), modelo GFS de la NOAA." : "Traer el viento manda la posición del volcán a Open-Meteo.");
      },
      escena: function (o) { niv(); return rosa(o, S().viento, nivel); }, ejemplo: ej, ejArriba: true,
      resultado: function () { var s = S(), w = parejo() ? s.viento[0] : arriba(); return { tit: "La ceniza va hacia el", valor: B.rumboTxt(w.dir), nota: "A " + sig(w.v * 3.6) + " km/h" + (parejo() ? ", igual a toda altura." : " en el viento de " + sig(km(w.z)) + " km, el más cercano al tope de la columna."), aviso: s.puesto.viento || !hay() ? hay() ? "" : "Es un viento de partida." : "Todavía es el viento de partida." }; },
      acciones: {
        niv: function (i) { nivel = +i; }, z: function (t) { var v = M.leer(t); if (!(v >= 0 && v <= 60000)) return "Escribe una altura entre 0 y 60000 m."; if (S().viento.some(function (w) { return w !== niv() && w.z === v; })) return "Ya hay viento para esa altura."; B.cambiar("viento", function () { niv().z = v; }); },
        mas: function () { B.cambiar("viento", function (s) { var u = s.viento[s.viento.length - 1]; s.viento.push({ z: u.z + 3000, v: u.v, dir: u.dir }); nivel = s.viento.length - 1; }); }, quitar: function () { B.cambiar("viento", function (s) { s.viento.splice(nivel, 1); }); },
        cambia: function () { B.cambiar("viento", function (s) { var w = s.viento[0], z = Math.round((s.zv + s.H) / 2000) * 1000; s.viento = [{ z: 0, v: w.v, dir: w.dir }, { z: z, v: w.v, dir: giro(w.dir + 20) }, { z: Math.max(z + 3000, Math.ceil(s.H / 1000) * 1000), v: +(w.v * 1.5).toFixed(1), dir: giro(w.dir + 40) }]; nivel = 0; }); return "Puse tres alturas para empezar. Cambia cada una."; },
        igual: function () { var w = niv(); B.cambiar("viento", function (s) { s.viento = [{ z: 0, v: w.v, dir: w.dir }, { z: Math.max(30000, s.H + 2000), v: w.v, dir: w.dir }]; nivel = 0; }); }, traer: function () { B.traerViento(); return "Pidiendo el viento…"; }
      },
      arte: function (o) { return rosa(o, [{ z: 0, v: 5, dir: 215 }, { z: 6000, v: 9, dir: 245 }, { z: 12000, v: 14, dir: 275 }], 2); }
    },
    ceniza: {
      nombre: "La ceniza", da: "Dónde cae y qué tan gruesa", panel: "escenario", banda: "Mapa con fondo, isopacas, probabilidad y consulta por punto.",
      pregunta: function () { return "¿Dónde cae la ceniza?"; },
      estado: function () { var R = B.malla(); return { hay: hay(), texto: R ? "Llega a " + Math.round(B.alcance(R.malla, S().rhoDep / 1000)) + " km (1 mm)" : "Calculando…" }; },
      datos: function () { var R = B.malla(), s = S(); if (!R) return M.pista("Calculando…"); var m = R.malla; return M.chips("ext", [["1", "1 mm"], ["0.1", "0.1 mm"], ["0.01", "0.01 mm"]], s.ext, "Mostrar hasta") + "<div>" + M.et("Área cubierta") + "<div class='f-lista'>" + [[1, "1 mm o más"], [10, "1 cm o más"], [100, "10 cm o más"]].map(function (z) { var a = B.area(m, z[0] * s.rhoDep / 1000); return "<div class='f-dato'><b>" + (a ? sig(a) + " km²" : "nada") + "</b><span>" + z[1] + "</span></div>"; }).join("") + "</div></div>" + leyenda(); },
      escena: function (o) { return deEstado(o); }, ejemplo: ej, ejArriba: true,
      resultado: function () { var R = B.malla(), s = S(); if (!R) return { tit: "La ceniza", vacio: "Calculando…" }; var a = B.alcance(R.malla, s.rhoDep / 1000), av = B.avisos().join(" ") || ""; return { tit: a ? "Con 1 mm o más llega a" : "Ningún lugar pasa de 1 mm", valor: a ? Math.round(a) : B.espesorTxt(B.mm(cifra(R.malla))), u: a ? "km" : "", nota: a ? "Medidos desde el volcán. " + Math.round(100 * R.masaMalla / R.p.M) + " % de la ceniza cae dentro del dibujo." : "Es lo más grueso que se calcula.", aviso: B.calculando() ? "Calculando…" : av || (hay() ? "" : "Sale de valores de partida, no de tu volcán.") }; },
      acciones: { ext: function (v) { B.extension(v); } },
      arte: function (o) { return mapa(o, deMuestra()); }
    },
    sitio: {
      nombre: "Tu sitio", da: "Cuánta ceniza cae en un lugar", panel: "sitios", banda: "Todos los sitios, buscador, cotas e incertidumbre.",
      pregunta: function () { return "¿Cuánta cae en tu lugar?"; },
      estado: function () { var e = elSitio(); return { hay: !!(e && S().puesto.sitio), texto: e ? e.s.nombre + ": " + B.espesorTxt(e.mm) : "", falta: "Elegir lugar" }; },
      datos: function () { var s = S(), e = elSitio(), n = S().unc; return (s.sitios.length ? M.lista("cual", "Lugar", s.sitios.map(function (z, i) { return [i, z.nombre]; }), e ? e.i : 0) : "") + M.texto("nuevo", "O pon el tuyo: nombre; latitud; longitud", "", "Mi casa; -0.91; -77.81") + (e ? M.accion("dudar", B.corriendo() ? "Calculando…" : "Ver cuánto puede variar") + M.pista("Repite el cálculo " + n.n + " veces cambiando la erupción y el viento dentro de rangos que eliges en Más detalle.") : ""); },
      escena: function (o) { var e = elSitio(); return capa(o, e ? e.mm : 0); }, ejemplo: ej,
      resultado: function () { var e = elSitio(), p = prob(); if (!e) return { tit: "Tu sitio", vacio: B.calculando() ? "Calculando…" : "Sin lugares", nota: "Pon uno con su latitud y longitud." }; var t = e.mm < 0.001 ? ["Casi nada", ""] : partes(B.espesorTxt(e.mm)); return { tit: "En " + esc(e.s.nombre) + " caen", valor: t[0], u: t[1], nota: efecto(e.mm) + " Está a " + sig(e.d.d) + " km al " + B.rumboTxt(e.d.az) + "." + (p ? " Podría ir de " + B.espesorTxt(p.a) + " a " + B.espesorTxt(p.b) + " (90 % de " + p.n + " corridas)." : ""), aviso: hay() ? "" : "Sale de valores de partida, no de tu volcán." }; },
      acciones: { cual: function (i) { B.sitio(+i); }, nuevo: function (t) { if (!t.trim()) return; var r = LECTURA.sitios(t); if (!r.sitios.length) return "Escribe nombre, latitud y longitud separados por punto y coma."; B.sitio(r.sitios[0]); }, dudar: function () { B.incertidumbre(); } },
      arte: function (o) { return capa(o, 32); }
    },
    medido: {
      nombre: "Lo medido", da: "Si el cálculo calza con el campo", panel: "ajuste", banda: "Lectura de datos, parámetros por ajustar y resultado del ajuste.",
      pregunta: function () { return "¿Calza con lo que mediste?"; },
      estado: function () { var q = comparado(); return { hay: !!q, texto: q ? (S().ajuste.sintetico ? "Simulación, " : "") + M.plural(q.length, "punto") + (isFinite(q.factor) ? ", se aparta × " + sig(q.factor) : "") : "", falta: "Pegar medidas" }; },
      datos: function () { var a = S().ajuste, q = comparado(); return M.et(a.coord === "utm" ? "Una medida por fila: este, norte y espesor." : "Una medida por fila: latitud, longitud y espesor.") + M.pega("texto", a.texto, a.coord === "utm" ? "791200, 9943600, 2.5\n789400, 9941800, 1.8" : "-0.510, -78.567, 2.5\n-0.525, -78.583, 1.8", 5, "Medidas de ceniza") + M.chips("un", [["cm", "cm"], ["mm", "mm"], ["kgm2", "kg/m²"]], a.medida, "Unidad") + M.chips("co", [["geo", "Latitud y longitud"], ["utm", "UTM"]], a.coord, "Coordenadas") + (q && q.length > 2 ? M.accion("ajustar", B.ajustando() ? "Buscando…" : "Buscar la erupción que mejor calza") + (B.ajuste() ? M.pista(esc(ajusteTxt())) + M.accion("usar", "Usar esa erupción") : "") : ""); },
      escena: function (o) { var q = comparado(); return q && q.some(function (p) { return p.obs > 0 && p.cal > 0; }) ? cruce(o, q) : deEstado(o, { sitios: [] }); }, ejemplo: function () { return S().ajuste.sintetico ? 'Datos sintéticos' : ej(); }, ejArriba: true,
      resultado: function () { var q = comparado(), t = S().ajuste.texto.trim(), l = B.leido(); if (!q) return { tit: "Lo medido", vacio: t ? "No entiendo las filas" : "Sin medidas", nota: t ? l : "Es opcional. Sirve para comprobar el cálculo." }; if (!isFinite(q.factor)) return { tit: "Donde mediste, el cálculo da", vacio: "Casi nada", nota: "Revisa el volcán, el viento y las coordenadas.", aviso: /no entendí|repetidas|300 km/.test(l) ? l : "" }; return { tit: "El cálculo se aparta", valor: "× " + sig(q.factor), nota: (q.factor < 1.5 ? "Calza bien con " : q.factor < 3 ? "Calza a medias con " : "No calza con ") + M.plural(q.length, "medida") + "." + (q.factor >= 1.2 ? q.sesgo > 1.2 ? " En general calcula de más." : q.sesgo < 0.83 ? " En general calcula de menos." : " Unos salen altos y otros bajos." : ""), aviso: /no entendí|repetidas|300 km/.test(l) ? l : "" }; },
      acciones: { texto: function (t) { if (t !== S().ajuste.texto) B.medidas(t); }, un: function (v) { B.opcion("medida", v); }, co: function (v) { B.opcion("coord", v); }, ajustar: function () { return B.ajustar(); }, usar: function () { B.usarAjuste(); return "La erupción usa ahora los valores ajustados."; } },
      arte: function (o) { var q = [[2, 2.4], [5, 4.1], [9, 11], [18, 15], [30, 38], [55, 47], [90, 120], [160, 150], [300, 360]].map(function (z) { return { obs: z[0], cal: z[1] }; }); q.u = "mm"; return cruce(o, q); }
    }
  };
  function pos(k, t, a, b) { var v = M.leer(t); if (!(v >= a && v <= b)) return "Escribe un número entre " + a + " y " + b + "."; B.cambiar("volcan", function (s) { s[k] = v; s.volcan = ""; }); }

  // ---------------------------------------------------------------- informe
  function informe(ancho) {
    var s = S(), p = s.puesto, R = B.malla(), m = B.masa(), e = elSitio(), q = comparado(), cif = [], sec = [], rev = B.avisos().slice(), bien = [], sup = [], fal = [], refs = ["Bonadonna, C., Connor", "Mastin"], t, hs = km(s.H - s.zv);
    cif.push(["erupcion", "Columna sobre el mar", sig(km(s.H)), "km"], ["erupcion", "Masa total", B.cient(m), "kg"]); if (R) cif.push(["ceniza", "Alcance de 1 mm", String(Math.round(B.alcance(R.malla, s.rhoDep / 1000))), "km"]); if (e && p.sitio) { t = partes(B.espesorTxt(e.mm)); cif.push(["sitio", "En " + e.s.nombre, t[0], t[1]]); } if (q && isFinite(q.factor)) cif.push(["medido", s.ajuste.sintetico ? "Se aparta de la simulación" : "Se aparta de lo medido", "× " + sig(q.factor), ""]);
    var como = s.modo === "mastin" ? "a partir de " + sig(s.dur) + " min de duración y la altura (Mastin et al., 2009)" : s.modo === "volumen" ? "a partir del volumen, " + sig(s.V) + " km³ a " + s.rhoDep + " kg/m³" : "puesta como masa";
    sec.push({ t: "La erupción", html: M.figura(columna(M.caja(ancho, 420), { H: s.H, zv: s.zv }), "Alturas en kilómetros sobre el mar.") + (t = M.dl([["Volcán", (s.volcan || "Posición propia")], ["Centro de emisión", s.lat.toFixed(3) + ", " + s.lon.toFixed(3) + ", a " + s.zv + " m"], ["Columna", sig(hs) + " km sobre el cráter"], ["Masa", B.cient(m) + " kg, " + como], ["Tamaño de grano", "mediana de " + B.diametroTxt(s.phiMed) + " (" + sig(s.phiMed) + " φ), desviación de " + sig(s.phiSig) + " φ"]])).html, txt: ["Volcán: " + (s.volcan || "posición propia") + " (" + s.lat.toFixed(3) + ", " + s.lon.toFixed(3) + ", " + s.zv + " m)", "Columna: " + sig(km(s.H)) + " km sobre el mar, " + sig(hs) + " km sobre el cráter", "Masa: " + B.cient(m) + " kg, " + como, "Mediana del grano: " + B.diametroTxt(s.phiMed)] });
    t = M.tabla([["Altura (m)", 1], ["Rapidez (m/s)", 1], ["Va hacia", 1]], (parejo() ? [s.viento[0]] : s.viento).map(function (w) { return [parejo() ? "todas" : Math.round(w.z), sig(w.v), Math.round(giro(w.dir)) + "°, " + B.rumboTxt(w.dir)]; }));
    sec.push({ t: "El viento", html: M.figura(rosa(M.caja(ancho, 400), s.viento, s.viento.indexOf(arriba())), "Visto desde arriba. Más oscuro, más alto. Las flechas van hacia donde se mueve la ceniza.") + t.html + (s.vientoFuente ? "<p class='nota'>" + esc(s.vientoFuente) + ". Open-Meteo (CC BY 4.0), modelo GFS de la NOAA.</p>" : ""), txt: t.txt });
    if (R) { var A = [1, 10, 100].map(function (z) { return [COLORES.etiqueta(z, "mm") + " o más", B.area(R.malla, z * s.rhoDep / 1000)]; }); t = M.tabla([["Espesor"], ["Área (km²)", 1]], A.map(function (z) { return [z[0], z[1] ? sig(z[1]) : "0"]; })); sec.push({ t: "La ceniza", html: M.figura(deEstado(M.caja(ancho, 480)), "Espesor con un depósito de " + s.rhoDep + " kg/m³. El triángulo rojo es el volcán.") + leyenda() + t.html, txt: t.txt }); } else fal.push("El mapa todavía se está calculando.");
    var c = B.cargas(), r = B.mc(); if (c && s.sitios.length) {
      var o = s.sitios.map(function (z, i) { return { s: z, i: i, mm: B.mm(c[i]), d: B.distancia(z) }; }).sort(function (a, b) { return b.mm - a.mm; }), l = o.slice(0, 12); if (e && p.sitio && !l.some(function (z) { return z.i === e.i; })) l.push(o.filter(function (z) { return z.i === e.i; })[0]);
      t = M.tabla([["Lugar"], ["Distancia", 1], ["Espesor", 1], ["Carga", 1]].concat(r ? [["Rango del 90 %", 1]] : []), l.map(function (z) { return [z.s.nombre, sig(z.d.d) + " km al " + B.rumboTxt(z.d.az), B.espesorTxt(z.mm), B.cargaTxt(c[z.i])].concat(r && r.sitios[z.i] ? [B.espesorTxt(B.mm(r.sitios[z.i].p05)) + " a " + B.espesorTxt(B.mm(r.sitios[z.i].p95))] : r ? ["—"] : []); }));
      sec.push({ t: "Los lugares", html: (e && p.sitio ? "<p>En " + esc(e.s.nombre) + " caen " + B.espesorTxt(e.mm) + ". " + efecto(e.mm) + "</p>" : "") + t.html + "<p class='nota'>" + (o.length > l.length ? "Los " + l.length + " con más ceniza, de " + o.length + ". " : "") + (r ? "Rango entre los percentiles 5 y 95 de " + r.sitios[0].cargas.length + " corridas." : "") + "</p>", txt: t.txt }); refs.push("Wilson"); if (!r) fal.push("Cuánto puede variar la ceniza en cada lugar (ficha Tu sitio).");
    }
    if (q) {
      t = M.tabla([["Punto"], [(s.ajuste.sintetico ? "Sintético (" : "Medido (") + q.u + ")", 1], ["Calculado (" + q.u + ")", 1]], q.slice(0, 40).map(function (z) { return [z.nombre, sig(z.obs), sig(z.cal)]; }));
      sec.push({ t: s.ajuste.sintetico ? "Datos sintéticos" : "Lo medido", html: (isFinite(q.factor) ? M.figura(cruce(M.caja(ancho, 460), q), "Sobre la línea roja, el cálculo coincide con el dato.") : "") + t.html + (q.length > 40 ? "<p class='nota'>Las primeras 40 de " + q.length + " medidas.</p>" : ""), txt: t.txt });
      if (s.ajuste.sintetico) { rev.push("La lista contiene datos sintéticos. No sirve para validar la erupción."); fal.push("Medidas de campo independientes."); } else if (isFinite(q.factor)) (q.factor < 1.5 ? bien : rev).push("El cálculo se aparta de lo medido, típicamente, por un factor de " + sig(q.factor) + "."); if (q.cero) rev.push("En " + M.plural(q.cero, "punto") + " el cálculo da casi cero."); if (/no entendí|repetidas|300 km/.test(B.leido())) rev.push(B.leido());
    } else {
      if (s.ajuste.texto.trim()) rev.push(B.leido());
      fal.push("Espesores medidos en el campo, para comprobar el cálculo.");
    }
    var no = []; [["volcan", "el volcán"], ["H", "la altura de la columna"], ["masa", "la cantidad de ceniza"], ["grano", "el tamaño de grano"], ["viento", "el viento"]].forEach(function (z) { if (!p[z[0]]) no.push(z[1]); }); if (no.length) sup.push("No pusiste " + M.unir(no).replace(/ y (?=[^y]*$)/, " ni ") + ": " + (no.length === 1 ? "quedó" : "quedaron") + " con el valor de partida.");
    if (s.ejemplo) { sup.push(B.EJEMPLOS[s.ejemplo].nota); refs.push(s.ejemplo === "reventador2002" ? "Hall, M." : s.ejemplo === "tungurahua2006" ? "Eychenne" : "Volentik"); if (s.ejemplo === "pululahua") refs.push("Constantinescu"); }
    sup.push("El viento es igual en todo el mapa y no cambia durante la erupción.", "La columna es vertical y cada partícula cae sola: no se agregan ni las lava la lluvia.", "El depósito tiene " + s.rhoDep + " kg/m³. La ceniza mojada pesa más."); if (s.volcan) refs.push("Global Volcanism");
    return { nombre: s.volcan ? "Ceniza de " + s.volcan : "Caída de ceniza", tipo: "Informe de caída de ceniza", ejemplo: s.ejemplo ? "Es una erupción publicada, puesta para probar la página: algunos valores son supuestos." : s.caso ? "Escenario modificado a partir de un ejemplo publicado. Puede conservar valores supuestos del ejemplo." : "", cifras: cif, secciones: sec, bien: bien, revisar: rev, supuesto: sup, falta: fal, refs: M.referencias(METODO.HTML, refs), pie: "Hecho con Ceniza volcánica. No es un pronóstico oficial: para alertas sigue al Instituto Geofísico (IG-EPN) y a las autoridades de gestión de riesgos." };
  }

  function ct(que, k, op, f) { f = f || 1; op.leer = function () { return S()[k] / f; }; op.poner = function (v) { B.cambiar(que, function (s) { s[k] = +(v * f).toPrecision(8); }); }; return op; }
  function vt(k, op) { op.leer = function () { return k === "dir" ? Math.round(giro(niv().dir) * 10) / 10 : niv().v; }; op.poner = function (x) { var p = parejo(); B.cambiar("viento", function (s) { (p ? s.viento : [niv()]).forEach(function (w) { w[k] = k === "dir" ? giro(x) : x; }); }); }; return op; }
  M.iniciar({
    clave: B.clave(), almacen: B.almacen, color: COLOR, orden: ["volcan", "erupcion", "viento", "ceniza", "sitio", "medido"], datos: ["volcan", "erupcion", "viento", "sitio", "medido"], fichas: F, paneles: ["volcan", "erupcion", "viento", "escenario", "sitios", "ajuste", "metodologia"], metodo: "metodologia", abrirPanel: B.abrirPanel,
    tuEstudio: "Tu erupción", ejNombre: "Por ejemplo, Simulacro Cotopaxi", ejSitio: "Por ejemplo, Latacunga", pregunta: "¿Dónde caería la ceniza?", sub: "Elige un volcán, dile qué tan grande es la erupción y hacia dónde sopla, y verás cuánta ceniza cae en cada lugar.", conQue: "Elige un volcán o cambia la erupción.",
    controles: {
      H: ct("H", "H", { et: "Altura de la columna", ayuda: "sobre el nivel del mar", u: "km", min: 4, max: 40, base: 10, paso: 0.5, tope: [0.5, 50] }, 1000), dur: ct("masa", "dur", { et: "Duración", u: "min", min: 5, max: 1440, base: 60, log: true, tope: [1, 20000] }),
      V: ct("masa", "V", { et: "Volumen del depósito", u: "km³", min: 0.0001, max: 20, base: 0.01, log: true, tope: [0.0000001, 1000] }), M: ct("masa", "M", { et: "Masa", ayuda: "3e11 es 300 000 millones", u: "kg", min: 1e7, max: 1e14, base: 1e10, log: true, tope: [1e3, 1e16], fmt: function (x) { return x >= 1e6 ? x.toExponential().replace("+", "") : String(x); } }),
      dir: vt("dir", { et: "Va hacia", ayuda: "0 norte, 90 este, 180 sur, 270 oeste", u: "°", min: 0, max: 360, base: 270, paso: 5, tope: [0, 360] }), vel: vt("v", { et: "Rapidez", u: "m/s", min: 0, max: 60, base: 10, paso: 1, tope: [0, 150] })
    },
    hayDatos: hay, ejemplo: { es: function () { return !!(S().ejemplo || S().caso); }, abrir: B.ejemplo, texto: "Escenario basado en un ejemplo publicado. Puede incluir cambios y valores supuestos." }, informe: informe
  });
})();
