/* Lectura de listas pegadas: sitios y medidas del depósito. Lo que no se entiende se devuelve con su número de línea. */
(function (root) {
  "use strict";
  var N = (typeof module !== "undefined" && module.exports) ? require("../vendor/nucleo/nucleo.js") : root.Nucleo;

  function filas(texto) {
    return String(texto || "").split(/\r?\n/).map(function (l, i) { return { linea: i + 1, texto: l.trim() }; })
      .filter(function (f) { return f.texto && f.texto[0] !== "#"; });
  }
  function enElMapa(lat, lon) { return Math.abs(lat) <= 90 && Math.abs(lon) <= 180; }   // falso también con NaN
  function vacia(t) { return t === undefined || t === ""; }

  /** «nombre; latitud; longitud; cota». Sin cota queda z = null. Devuelve {sitios, malas: [línea]}. */
  function sitios(texto) {
    var out = [], malas = [];
    filas(texto).forEach(function (f) {
      var c = N.columnas(f.texto) || [], lat = N.numero(c[1]), lon = N.numero(c[2]), z = vacia(c[3]) ? null : N.numero(c[3]);
      if (!enElMapa(lat, lon) || (z !== null && !isFinite(z)) || c.length > 4) { malas.push(f.linea); return; }
      out.push({ nombre: c[0] || "Sitio", lat: lat, lon: lon, z: z });
    });
    return { sitios: out, malas: malas };
  }

  /** «coordenada 1; coordenada 2; medida; cota». Sin cota queda z = null. Devuelve {medidas: [{a, b, medida, z, linea}], malas}. */
  function medidas(texto) {
    var out = [], malas = [];
    filas(texto).forEach(function (f) {
      var c = N.columnas(f.texto) || [], v = c.slice(0, 3).map(N.numero), z = vacia(c[3]) ? null : N.numero(c[3]);
      if (c.length < 3 || c.length > 4 || !v.every(isFinite) || !(v[2] > 0) || (z !== null && !isFinite(z))) { malas.push(f.linea); return; }
      out.push({ a: v[0], b: v[1], medida: v[2], z: z, linea: f.linea });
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
