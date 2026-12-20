/* Figura para publicar: mapa en km desde el centro de emisión, con la capa en
   clases de color, las isolíneas, los sitios, la leyenda y los datos del escenario.
   Sale como SVG (vectorial, salvo la capa de color) o como PNG. */
(function (root) {
  "use strict";
  var C = root.COLORES;
  var ANCHO = 1000, ALTO = 820, MAP = { x: 70, y: 70, w: 650, h: 650 };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function paso(r) { var b = r / 6, m = Math.pow(10, Math.floor(Math.log10(b))), x = b / m; return (x < 1.5 ? 1 : x < 3 ? 2 : x < 7 ? 5 : 10) * m; }

  function raster(capa) {
    var m = capa.m, cv = document.createElement("canvas");
    cv.width = m.nx; cv.height = m.ny;
    var ctx = cv.getContext("2d"), img = ctx.createImageData(m.nx, m.ny);
    for (var k = 0; k < capa.v.length; k++) {
      var cl = C.clase(capa.esc, capa.v[k]);
      if (cl < 0) continue;
      var col = capa.esc.colores[cl];
      img.data[4 * k] = col[0]; img.data[4 * k + 1] = col[1]; img.data[4 * k + 2] = col[2]; img.data[4 * k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL("image/png");
  }

  function svg(D) {
    var capa = D.capa, m = capa.m, S = D.S, P = D.proy;
    // Extensión en km (bordes de las celdas) con la misma escala en los dos ejes.
    var e0 = (m.lim.eMin - m.de / 2) / 1000, e1 = (m.lim.eMax + m.de / 2) / 1000, n0 = (m.lim.nMin - m.dn / 2) / 1000, n1 = (m.lim.nMax + m.dn / 2) / 1000;
    var esc1 = Math.min(MAP.w / (e1 - e0), MAP.h / (n1 - n0));
    var w = (e1 - e0) * esc1, h = (n1 - n0) * esc1, ox = MAP.x + (MAP.w - w) / 2, oy = MAP.y + (MAP.h - h) / 2;
    function X(e) { return ox + (e - e0) * esc1; }
    function Y(n) { return oy + (n1 - n) * esc1; }
    var o = [];
    o.push('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + ANCHO + '" height="' + ALTO + '" viewBox="0 0 ' + ANCHO + " " + ALTO + '" font-family="Helvetica, Arial, sans-serif">');
    o.push('<rect width="100%" height="100%" fill="#ffffff"/>');
    var tit = (S.volcan || "Centro de emisión") + ": " + capa.titulo.toLowerCase();
    o.push('<text x="' + MAP.x + '" y="34" font-size="20" font-weight="bold" fill="#1f2328">' + esc(tit.charAt(0).toUpperCase() + tit.slice(1)) + "</text>");
    o.push('<text x="' + MAP.x + '" y="56" font-size="13" fill="#5f6368">' + esc("Columna de " + (S.H / 1000).toFixed(1) + " km s.n.m. (" + ((S.H - S.zv) / 1000).toFixed(1) + " km sobre el cráter), masa " + D.cient(D.masa) + " kg, mediana " + S.phiMed + " φ, σ " + S.phiSig + " φ") + "</text>");
    o.push('<defs><clipPath id="marco"><rect x="' + ox + '" y="' + oy + '" width="' + w + '" height="' + h + '"/></clipPath></defs>');
    o.push('<rect x="' + ox + '" y="' + oy + '" width="' + w + '" height="' + h + '" fill="#f7f6f2"/>');
    var rst = raster(capa);
    o.push('<image x="' + ox + '" y="' + oy + '" width="' + w + '" height="' + h + '" preserveAspectRatio="none" style="image-rendering:pixelated" xlink:href="' + rst + '"/>');
    // Rejilla y marcas en km.
    var p = paso(Math.max(e1 - e0, n1 - n0)), g = [];
    for (var v = Math.ceil(e0 / p) * p; v <= e1; v += p) {
      g.push('<line x1="' + X(v) + '" y1="' + oy + '" x2="' + X(v) + '" y2="' + (oy + h) + '" stroke="#000" stroke-opacity="0.12"/>');
      g.push('<text x="' + X(v) + '" y="' + (oy + h + 18) + '" font-size="12" text-anchor="middle" fill="#1f2328">' + (+v.toFixed(3)) + "</text>");
    }
    for (v = Math.ceil(n0 / p) * p; v <= n1; v += p) {
      g.push('<line x1="' + ox + '" y1="' + Y(v) + '" x2="' + (ox + w) + '" y2="' + Y(v) + '" stroke="#000" stroke-opacity="0.12"/>');
      g.push('<text x="' + (ox - 8) + '" y="' + (Y(v) + 4) + '" font-size="12" text-anchor="end" fill="#1f2328">' + (+v.toFixed(3)) + "</text>");
    }
    o.push(g.join(""));
    o.push('<text x="' + (ox + w / 2) + '" y="' + (oy + h + 40) + '" font-size="13" text-anchor="middle" fill="#1f2328">Distancia al este del centro de emisión (km)</text>');
    o.push('<text x="' + (ox - 50) + '" y="' + (oy + h / 2) + '" font-size="13" text-anchor="middle" fill="#1f2328" transform="rotate(-90 ' + (ox - 50) + " " + (oy + h / 2) + ')">Distancia al norte (km)</text>');
    // Isolíneas.
    if (D.iso) {
      var lin = ['<g clip-path="url(#marco)" fill="none" stroke="#3b2414" stroke-width="1.1">'];
      D.iso.lineas.forEach(function (iso) {
        iso.lineas.forEach(function (ll) {
          if (ll.length < 3) return;
          var d = ll.map(function (q, i) { var k = P.aKm(q[1], q[0]); return (i ? "L" : "M") + X(k[0]).toFixed(1) + "," + Y(k[1]).toFixed(1); }).join("");
          lin.push('<path d="' + d + '"/>');
        });
      });
      lin.push("</g>");
      o.push(lin.join(""));
    }
    // Sitios.
    var st = ['<g clip-path="url(#marco)" font-size="11" fill="#1f2328">'];
    S.sitios.forEach(function (s, i) {
      var k = P.aKm(s.lon, s.lat), x = X(k[0]), y = Y(k[1]);
      if (x < ox || x > ox + w || y < oy || y > oy + h) return;
      st.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.2" fill="#fff" stroke="#1f2328" stroke-width="1.3"/>');
      var etq = s.nombre + (D.sitios ? " " + D.espesorTxt(D.sitios[i] / S.rhoDep * 1000) : "");
      st.push('<text x="' + (x + 6).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" paint-order="stroke" stroke="#fff" stroke-width="3">' + esc(etq) + "</text>");
    });
    st.push("</g>");
    o.push(st.join(""));
    // Centro de emisión.
    o.push('<path d="M' + X(0) + "," + (Y(0) - 9) + " l8,14 h-16 Z\" fill=\"#b3261e\" stroke=\"#fff\" stroke-width=\"1.2\"/>");
    o.push('<rect x="' + ox + '" y="' + oy + '" width="' + w + '" height="' + h + '" fill="none" stroke="#1f2328" stroke-width="1.2"/>');
    // Norte y escala.
    var nx = ox + w - 26, ny = oy + 16;
    o.push('<path d="M' + nx + "," + ny + " l7,20 l-7,-6 l-7,6 Z\" fill=\"#1f2328\"/><text x=\"" + nx + '" y="' + (ny + 34) + '" font-size="12" text-anchor="middle" font-weight="bold" fill="#1f2328">N</text>');
    var ek = paso((e1 - e0) / 1.5);
    o.push('<rect x="' + (ox + 12) + '" y="' + (oy + h - 30) + '" width="' + (ek * esc1 + 16) + '" height="22" fill="#fff" fill-opacity="0.8"/>');
    o.push('<line x1="' + (ox + 20) + '" y1="' + (oy + h - 14) + '" x2="' + (ox + 20 + ek * esc1) + '" y2="' + (oy + h - 14) + '" stroke="#1f2328" stroke-width="3"/>');
    o.push('<text x="' + (ox + 20 + ek * esc1 / 2) + '" y="' + (oy + h - 18) + '" font-size="11" text-anchor="middle" fill="#1f2328">' + (+ek.toFixed(3)) + " km</text>");
    // Leyenda.
    var lx = MAP.x + MAP.w + 40, ly = MAP.y + 10;
    o.push('<text x="' + lx + '" y="' + ly + '" font-size="14" font-weight="bold" fill="#1f2328">' + esc(capa.titulo) + "</text>");
    var usadas = {}; for (var q = 0; q < capa.v.length; q++) { var c = C.clase(capa.esc, capa.v[q]); if (c >= 0) usadas[c] = true; }
    var yy = ly + 16;
    for (var i = capa.esc.niveles.length - 1; i >= 0; i--) {
      if (!usadas[i]) continue;
      var hasta = i < capa.esc.niveles.length - 1 ? " a " + C.etiqueta(capa.esc.niveles[i + 1], capa.unidad) : " o más";
      o.push('<rect x="' + lx + '" y="' + yy + '" width="22" height="16" fill="' + C.rgb(capa.esc.colores[i]) + '" stroke="#999" stroke-width="0.5"/>');
      o.push('<text x="' + (lx + 30) + '" y="' + (yy + 12) + '" font-size="12" fill="#1f2328">' + esc(C.etiqueta(capa.esc.niveles[i], capa.unidad) + hasta) + "</text>");
      yy += 22;
    }
    yy += 16;
    var txt = ["Viento (hacia donde va):"];
    D.S.viento.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (wv) {
      txt.push((wv.z / 1000).toFixed(1) + " km: " + (+wv.v.toFixed(1)) + " m/s hacia " + Math.round(((wv.dir % 360) + 360) % 360) + "°");
    });
    txt = txt.slice(0, 14);
    txt.push("", "K = " + S.K + " m²/s, C = " + S.C + " m²/s", "Umbral de caída = " + S.FTT + " s", "α = " + S.alfa + ", β = " + S.beta, "Depósito: " + S.rhoDep + " kg/m³", "Terreno a " + S.zp + " m");
    txt.forEach(function (t) { o.push('<text x="' + lx + '" y="' + yy + '" font-size="11.5" fill="#1f2328">' + esc(t) + "</text>"); yy += 16; });
    o.push('<text x="' + MAP.x + '" y="' + (ALTO - 18) + '" font-size="11" fill="#5f6368">Modelo de advección-difusión tipo Tephra2 (Bonadonna et al., 2005; Connor y Connor, 2006). No es un pronóstico oficial: en Ecuador, la información oficial es del IG-EPN. henryconteron.github.io/ceniza-volcanica</text>');
    o.push("</svg>");
    return o.join("");
  }

  function png(D, listo) {
    var texto = svg(D), img = new Image(), url = URL.createObjectURL(new Blob([texto], { type: "image/svg+xml" }));
    img.onload = function () {
      var cv = document.createElement("canvas"); cv.width = ANCHO * 2; cv.height = ALTO * 2;
      var ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = false; ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      cv.toBlob(listo, "image/png");
    };
    img.src = url;
  }

  root.FIGURA = { svg: svg, png: png };
})(this);
