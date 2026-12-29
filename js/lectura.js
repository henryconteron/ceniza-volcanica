/* Lectura de listas pegadas: sitios y medidas del depósito. Lo que no se entiende se devuelve con su número de línea. */
(function (root) {
  "use strict";
  var N = (typeof module !== "undefined" && module.exports) ? require("../vendor/nucleo/nucleo.js") : root.Nucleo;

  function filas(texto) {
    return String(texto || "").split(/\r\n?|\n/).map(function (l, i) { return { linea: i + 1, texto: l.replace(/^ +| +$/g, "") }; })
      .filter(function (f) { return f.texto.trim() && f.texto.trim()[0] !== "#"; });
  }
  function enElMapa(lat, lon) { return Math.abs(lat) <= 90 && Math.abs(lon) <= 180; }   // falso también con NaN
  function vacia(t) { return t === undefined || t === ""; }

  function columnas(t, sitio) {
    // Conservar la primera celda de Excel incluso cuando está vacía.
    var c = t.includes("\t") && !t.includes(";") ? t.split("\t").map(function (s) { return s.trim(); }) : N.columnas(t);
    if (!c) return [];
    // No distinguir a ciegas «medida,cota» de una medida con coma decimal,
    // ni una ubicación incompleta de un par de coordenadas enteras.
    if (!/[;\t]/.test(t) && /,/.test(t) && !/,\s/.test(t)) {
      if (c.length === 4 && /^[+−–-]?\d+$/.test(c[2]) && /^\d+$/.test(c[3])) return [];
      if (sitio && c.length === 3 && /^[+−–-]?\d+$/.test(c[1]) && /^\d+$/.test(c[2])) return [];
    }
    if (c.slice(sitio ? 1 : 0).some(function (s) { return /[.,]$/.test(s); })) return [];
    if ((!sitio && N.pareceMiles(c[2])) || N.pareceMiles(c[3])) return [];
    return c;
  }
  function cota(t) {
    if (vacia(t)) return null;
    var v = N.numero(t);
    return v >= 0 && v <= 6500 ? v : NaN;
  }

  /** «nombre; latitud; longitud; cota». Sin cota queda z = null. Devuelve {sitios, malas: [línea]}. */
  function sitios(texto) {
    var out = [], malas = [];
    filas(texto).forEach(function (f) {
      var c = columnas(f.texto, true), lat = N.numero(c[1]), lon = N.numero(c[2]), z = cota(c[3]);
      if (!enElMapa(lat, lon) || (z !== null && !isFinite(z)) || c.length > 4) { malas.push(f.linea); return; }
      out.push({ nombre: c[0] || "Sitio", lat: lat, lon: lon, z: z });
    });
    return { sitios: out, malas: malas };
  }

  /** «coordenada 1; coordenada 2; medida; cota». Sin cota queda z = null. Devuelve {medidas: [{a, b, medida, z, linea}], malas}. */
  function medidas(texto) {
    var out = [], malas = [];
    filas(texto).forEach(function (f) {
      var c = columnas(f.texto, false), v = c.slice(0, 3).map(N.numero), z = cota(c[3]);
      if (c.length < 3 || c.length > 4 || !v.every(isFinite) || !(v[2] > 0) || (z !== null && !isFinite(z))) { malas.push(f.linea); return; }
      var d = { a: v[0], b: v[1], medida: v[2], z: z, linea: f.linea };
      // Con espacios, la versión anterior solo reconocía comas decimales en el formato ±dígitos,dígitos.
      if (!/[;\t]/.test(f.texto) && c.some(function (s) { return s.includes(",") && !/^[+-]?\d+,\d+$/.test(s); })) {
        d.comaAntesOmitida = true;
      }
      out.push(d);
    });
    return { medidas: out, malas: malas };
  }

  /** «; no entendí las líneas 3, 7 y 2 más» */
  function avisoMalas(malas) {
    if (!malas.length) return "";
    var v = malas.slice(0, 5).join(", ") + (malas.length > 5 ? " y " + (malas.length - 5) + " más" : "");
    return "; no entendí " + (malas.length === 1 ? "la línea " : "las líneas ") + v;
  }

  var X = { sitios: sitios, medidas: medidas, avisoMalas: avisoMalas, enElMapa: enElMapa };
  if (typeof module !== "undefined" && module.exports) module.exports = X; else root.LECTURA = X;
})(this);
