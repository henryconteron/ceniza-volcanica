/* Gráficos SVG sin dependencias, con el estilo de las otras herramientas.
   Los colores vienen de clases CSS, así que respetan el modo claro y oscuro. */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var ANCHO = 680;
  var M = { izq: 64, der: 18, arr: 16, aba: 46 };

  function el(tag, attrs, padre, texto) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (texto !== undefined) e.textContent = texto;
    if (padre) padre.appendChild(e);
    return e;
  }
  function lienzo(cont, titulo, alto, ancho) {
    cont.innerHTML = "";
    var w = ancho || ANCHO;
    var svg = el("svg", { viewBox: "0 0 " + w + " " + alto, role: "img", class: "grafico", preserveAspectRatio: "xMidYMid meet" }, cont);
    if (titulo) el("title", {}, svg, titulo);
    return { svg: svg, x0: M.izq, x1: w - M.der, y0: alto - M.aba, y1: M.arr, alto: alto };
  }
  function lineal(d0, d1, r0, r1) { return function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); }; }
  function logEsc(d0, d1, r0, r1) { var a = Math.log10(d0), b = Math.log10(d1); return function (v) { return r0 + (Math.log10(v) - a) / (b - a) * (r1 - r0); }; }
  function pasoBonito(rango, n) {
    var bruto = rango / n, mag = Math.pow(10, Math.floor(Math.log10(bruto))), r = bruto / mag;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  }
  function marcas(d0, d1, n) {
    var p = pasoBonito(d1 - d0, n || 6), out = [];
    for (var v = Math.ceil(d0 / p) * p; v <= d1 + p * 1e-9; v += p) out.push(Math.abs(v) < p * 1e-9 ? 0 : v);
    return out;
  }
  function marcasLog(d0, d1) {
    var out = [];
    for (var e = Math.floor(Math.log10(d0)); e <= Math.ceil(Math.log10(d1)); e++) {
      var v = Math.pow(10, e);
      if (v >= d0 * 0.999 && v <= d1 * 1.001) out.push(v);
    }
    return out;
  }
  function fmt(v) {
    var a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 1e5 || a < 1e-3) return v.toExponential(0).replace("e+", "e");
    if (a >= 1) return String(+v.toFixed(2));
    return String(+v.toPrecision(2));
  }
  function ejes(L, sx, sy, mx, my, etqX, etqY) {
    var g = el("g", {}, L.svg);
    mx.forEach(function (v) {
      var x = sx(v);
      el("line", { x1: x, x2: x, y1: L.y0, y2: L.y1, class: "rejilla" }, g);
      el("text", { x: x, y: L.y0 + 16, "text-anchor": "middle", class: "etiqueta" }, g, fmt(v));
    });
    my.forEach(function (v) {
      var y = sy(v);
      el("line", { x1: L.x0, x2: L.x1, y1: y, y2: y, class: "rejilla" }, g);
      el("text", { x: L.x0 - 6, y: y + 4, "text-anchor": "end", class: "etiqueta" }, g, fmt(v));
    });
    el("rect", { x: L.x0, y: L.y1, width: L.x1 - L.x0, height: L.y0 - L.y1, class: "marco", fill: "none" }, g);
    if (etqX) el("text", { x: (L.x0 + L.x1) / 2, y: L.alto - 8, "text-anchor": "middle", class: "etiqueta" }, g, etqX);
    if (etqY) el("text", { x: 14, y: (L.y0 + L.y1) / 2, transform: "rotate(-90 14 " + (L.y0 + L.y1) / 2 + ")", "text-anchor": "middle", class: "etiqueta" }, g, etqY);
  }

  /* Perfil de viento: rapidez contra altura, con flechas de dirección (hacia donde va). */
  function viento(cont, niveles, zv, H) {
    var L = lienzo(cont, "Perfil de viento", 300);
    L.x1 -= 70;
    var zmax = Math.max(H, niveles.length ? niveles[niveles.length - 1].z : 0) * 1.05 / 1000;
    var vmax = Math.max(5, Math.max.apply(null, niveles.map(function (w) { return w.v; }))) * 1.15;
    var sx = lineal(0, vmax, L.x0, L.x1), sy = lineal(0, zmax, L.y0, L.y1);
    ejes(L, sx, sy, marcas(0, vmax, 6), marcas(0, zmax, 6), "Rapidez (m/s)", "Altura (km s.n.m.)");
    el("rect", { x: L.x0, y: sy(H / 1000), width: L.x1 - L.x0, height: sy(zv / 1000) - sy(H / 1000), class: "franja" }, L.svg);
    el("text", { x: L.x1 - 6, y: sy(H / 1000) + 14, "text-anchor": "end", class: "etiqueta" }, L.svg, "columna");
    var d = niveles.map(function (w, i) { return (i ? "L" : "M") + sx(w.v).toFixed(1) + "," + sy(w.z / 1000).toFixed(1); }).join("");
    el("path", { d: d, class: "linea s-viento", fill: "none" }, L.svg);
    niveles.forEach(function (w) {
      var y = sy(w.z / 1000);
      el("circle", { cx: sx(w.v), cy: y, r: 3, class: "punto s-viento" }, L.svg);
      var cx = L.x1 + 34, r = Math.PI / 180 * w.dir, l = 12;
      var x2 = cx + Math.sin(r) * l, y2 = y - Math.cos(r) * l, x1 = cx - Math.sin(r) * l, y1 = y + Math.cos(r) * l;
      el("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: "flecha-viento" }, L.svg);
      var a1 = r + Math.PI * 0.85, a2 = r - Math.PI * 0.85;
      el("path", { d: "M" + x2 + "," + y2 + "L" + (x2 + Math.sin(a1) * 6) + "," + (y2 - Math.cos(a1) * 6) + "L" + (x2 + Math.sin(a2) * 6) + "," + (y2 - Math.cos(a2) * 6) + "Z", class: "punta-viento" }, L.svg);
    });
    el("text", { x: L.x1 + 34, y: L.y1 + 4, "text-anchor": "middle", class: "etiqueta" }, L.svg, "va hacia");
  }

  /* Distribución de tamaños en un punto: barras por unidad φ (% de la carga). */
  function granos(cont, phis, cargas, ancho) {
    var tot = cargas.reduce(function (a, b) { return a + b; }, 0);
    if (!(tot > 0)) { cont.innerHTML = ""; return; }
    var clases = {};
    phis.forEach(function (p, i) { var k = Math.floor(p + 1e-9); clases[k] = (clases[k] || 0) + cargas[i]; });
    var ks = Object.keys(clases).map(Number).sort(function (a, b) { return a - b; });
    var L = lienzo(cont, "Tamaño de grano depositado", 240);
    var pct = ks.map(function (k) { return 100 * clases[k] / tot; });
    var ymax = Math.max.apply(null, pct) * 1.15;
    var x0 = ks[0], x1 = ks[ks.length - 1] + 1;
    var sx = lineal(x0, x1, L.x0, L.x1), sy = lineal(0, ymax, L.y0, L.y1);
    ejes(L, sx, sy, marcas(x0, x1, 10), marcas(0, ymax, 5), "Tamaño (φ); a la izquierda, más grueso", "% de la carga");
    var g = el("g", { class: "barras" }, L.svg);
    ks.forEach(function (k, i) {
      var r = el("rect", { x: sx(k) + 1, y: sy(pct[i]), width: Math.max(1, sx(k + 1) - sx(k) - 2), height: L.y0 - sy(pct[i]) }, g);
      el("title", {}, r, "φ " + k + " a " + (k + 1) + " (" + fmtD(k + 1) + " a " + fmtD(k) + "): " + pct[i].toFixed(1) + " %");
    });
    function fmtD(phi) { var mm = Math.pow(2, -phi); return mm >= 1 ? +mm.toFixed(2) + " mm" : +(mm * 1000).toPrecision(3) + " µm"; }
  }

  /* Observado contra calculado, en escala logarítmica, con la línea 1:1 y el factor 2. */
  function ajuste(cont, obs, calc, nombres, unidad) {
    var L = lienzo(cont, "Observado contra calculado", 380);
    var todos = obs.concat(calc).filter(function (v) { return v > 0; });
    var lo = Math.min.apply(null, todos) / 1.6, hi = Math.max.apply(null, todos) * 1.6;
    var sx = logEsc(lo, hi, L.x0, L.x1), sy = logEsc(lo, hi, L.y0, L.y1);
    ejes(L, sx, sy, marcasLog(lo, hi), marcasLog(lo, hi), "Observado (" + unidad + ")", "Calculado (" + unidad + ")");
    el("line", { x1: sx(lo), y1: sy(lo), x2: sx(hi), y2: sy(hi), class: "uno-a-uno" }, L.svg);
    [2, 0.5].forEach(function (f) {
      el("line", { x1: sx(lo), y1: sy(lo * f), x2: sx(hi), y2: sy(hi * f), class: "guia" }, L.svg);
    });
    obs.forEach(function (o, i) {
      if (!(o > 0) || !(calc[i] > 0)) return;
      var c = el("circle", { cx: sx(o), cy: sy(Math.max(calc[i], lo)), r: 4, class: "punto s-ajuste" }, L.svg);
      el("title", {}, c, (nombres[i] || "Punto " + (i + 1)) + ": observado " + fmt(o) + ", calculado " + fmt(calc[i]) + " " + unidad);
    });
    el("text", { x: L.x0 + 8, y: L.y1 + 16, class: "etiqueta" }, L.svg, "Línea continua 1:1; punteadas, el doble y la mitad");
  }

  /* Histograma de las corridas en un sitio (escala logarítmica). */
  function histograma(cont, valores, umbral, unidad, titulo) {
    var pos = valores.filter(function (v) { return v > 0; });
    if (pos.length < 2) { cont.innerHTML = "<p class='nota'>Casi todas las corridas dan cero en este sitio.</p>"; return; }
    var lo = Math.min.apply(null, pos), hi = Math.max.apply(null, pos);
    if (hi / lo < 1.5) { lo /= 1.3; hi *= 1.3; }
    var n = 24, a = Math.log10(lo), b = Math.log10(hi), w = (b - a) / n, cuenta = new Array(n).fill(0);
    pos.forEach(function (v) { cuenta[Math.min(n - 1, Math.floor((Math.log10(v) - a) / w))]++; });
    var L = lienzo(cont, titulo || "Distribución de las corridas", 220);
    var sx = logEsc(lo, hi, L.x0, L.x1), ymax = Math.max.apply(null, cuenta) * 1.15, sy = lineal(0, ymax, L.y0, L.y1);
    ejes(L, sx, sy, marcasLog(lo, hi).length ? marcasLog(lo, hi) : [lo, hi], marcas(0, ymax, 4), (titulo || "") + " (" + unidad + ")", "Corridas");
    var g = el("g", { class: "barras" }, L.svg);
    cuenta.forEach(function (c, i) {
      var xa = sx(Math.pow(10, a + i * w)), xb = sx(Math.pow(10, a + (i + 1) * w));
      el("rect", { x: xa + 0.5, y: sy(c), width: Math.max(0.5, xb - xa - 1), height: L.y0 - sy(c) }, g);
    });
    if (umbral > lo && umbral < hi) {
      el("line", { x1: sx(umbral), x2: sx(umbral), y1: L.y0, y2: L.y1, class: "marcador-umbral" }, L.svg);
      el("text", { x: sx(umbral) + 4, y: L.y1 + 12, class: "etiqueta" }, L.svg, "umbral");
    }
  }

  root.Graficos = { viento: viento, granos: granos, ajuste: ajuste, histograma: histograma };
})(this);
