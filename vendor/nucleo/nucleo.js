/* geo-nucleo 0.2.0 · Funciones comunes de las herramientas de geociencias. Sin dependencias.
   En el navegador queda en window.Nucleo; en Node se usa con require. */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.Nucleo = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SIGNOS = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  /** Texto seguro dentro de HTML o SVG, también en atributos con comilla simple o doble. */
  function esc(t) {
    return String(t === null || t === undefined ? "" : t).replace(/[&<>"']/g, function (c) { return SIGNOS[c]; });
  }

  /** Lee un número escrito a mano, con punto o coma decimal. Si sobra cualquier cosa («12abc», «1.200,5») da NaN:
      es preferible avisar que leer solo una parte. */
  function numero(t) {
    if (typeof t === "number") return t;
    t = String(t === null || t === undefined ? "" : t).trim().replace(/^[\u2212\u2013]/, "-");
    return /^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(t) ? Number(t.replace(",", ".")) : NaN;
  }

  /** «1.200» y «1,200» pueden ser mil doscientos o 1,2. Quien lee los datos decide qué hacer; aquí solo se detecta. */
  function pareceMiles(t) { return /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(String(t).trim()); }

  /** Separa las columnas de una línea pegada. Devuelve textos, o null si no se puede saber qué coma es decimal.
      Manda el primero que aparezca de: punto y coma, tabulador, coma, espacios. La coma es decimal si las columnas
      van separadas por otro signo («-0,51; -78,5; 2,5» o «-0,51 -78,5 2,5»). */
  function columnas(linea) {
    var t = String(linea === null || linea === undefined ? "" : linea).trim(), sep = /\s+/;
    if (!t) return [];
    if (/;/.test(t)) sep = /;/;
    else if (/\t/.test(t)) sep = /\t/;
    else if (/,/.test(t)) {
      if (/,\s/.test(t) && /\d,\d/.test(t)) return null;                 // «0,5, 1,2»
      var trozos = t.split(/\s+/), conComa = trozos.filter(function (x) { return /,/.test(x); });
      if (trozos.length < 2 || !conComa.every(function (x) { return /^[+-]?\d+,\d+$/.test(x); })) sep = /,/;
    }
    var c = t.split(sep).map(function (x) { return x.trim(); });
    while (c.length > 1 && c[c.length - 1] === "") c.pop();              // separador sobrante al final
    return c;
  }

  /** Lista de números escrita en un campo: «2, 5, 10», «2 5 10», «0,5; 2» o «0,5 2». Lo que no se entiende da NaN. */
  function lista(texto) {
    var t = String(texto === null || texto === undefined ? "" : texto).trim(), sep = /\s+/;
    if (/[;\n]/.test(t)) sep = /[;\n]+/;
    else if (/,\s/.test(t) && /\d,\d/.test(t)) return [NaN];
    else if (/,(\s|$)/.test(t) || !/\s/.test(t)) sep = /[,\s]+/;
    return t.split(sep).filter(function (x) { return x.trim(); }).map(numero);
  }

  function celda(v) {
    var s = v === null || v === undefined ? "" : String(v);
    return /[",;\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  /** Filas a CSV separado por comas. */
  function csv(filas) { return filas.map(function (f) { return f.map(celda).join(","); }).join("\n") + "\n"; }

  /** Estado a texto apto para un enlace (#d=…) y de vuelta. Compatible con los enlaces ya compartidos. */
  function codificar(o) {
    var bytes = new TextEncoder().encode(JSON.stringify(o)), s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodificar(t) {
    var s = atob(String(t).replace(/-/g, "+").replace(/_/g, "/")), bytes = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  }

  /** Descarga un texto o un Blob. */
  function descargar(nombre, contenido, tipo) {
    var b = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo || "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  return { VERSION: "0.2.0", esc: esc, numero: numero, pareceMiles: pareceMiles, columnas: columnas, lista: lista, celda: celda, csv: csv,
    codificar: codificar, decodificar: decodificar, descargar: descargar };
});
