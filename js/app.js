/* Interfaz de la herramienta de caída de ceniza. Cálculos en tephra.js y modelo.js. */
(function () {
  "use strict";
  var T = window.TEFRA, G = window.GEO, MO = window.MODELO, C = window.COLORES, GR = window.Graficos, LE = window.LECTURA;
  var N = window.Nucleo, esc = N.esc, descargar = N.descargar;
  var CLAVE = "ceniza-volcanica-v1";

  // ---------------------------------------------------------------- utilidades
  function $(id) { return document.getElementById(id); }
  function num(id) { return N.numero($(id).value); }
  function nota(txt) {
    var n = $("i-nota");
    n.textContent = txt; n.classList.toggle("oculta", !txt);
    if (txt) setTimeout(function () { if (n.textContent === txt) { n.textContent = ""; n.classList.add("oculta"); } }, 5000);
  }
  /* Número legible: 3.2 × 10¹¹ */
  var SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function cient(v, d) {
    if (!isFinite(v)) return "—";
    if (v === 0) return "0";
    var e = Math.floor(Math.log10(Math.abs(v))), m = v / Math.pow(10, e);
    if (+m.toFixed(d === undefined ? 1 : d) >= 10) { m /= 10; e++; }
    if (e >= -2 && e <= 3) return String(+v.toPrecision(3));
    return m.toFixed(d === undefined ? 1 : d) + " × 10" + String(e).split("").map(function (c) { return SUP[c]; }).join("");
  }
  /* Espesor en mm con unidad legible. */
  function espesorTxt(mm) {
    if (!isFinite(mm)) return "—";
    if (mm >= 10) return (+(mm / 10).toPrecision(3)) + " cm";
    if (mm >= 0.1) return (+mm.toPrecision(2)) + " mm";
    if (mm >= 0.001) return (+mm.toPrecision(2)) + " mm";
    return "menos de 0.001 mm";
  }
  function cargaTxt(c) {
    if (!isFinite(c)) return "—";
    if (c >= 1) return (+c.toPrecision(3)) + " kg/m²";
    if (c >= 0.001) return (+(c * 1000).toPrecision(3)) + " g/m²";
    return "menos de 1 g/m²";
  }
  var DIR8 = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
  function rumboTxt(az) { return DIR8[Math.round((((az % 360) + 360) % 360) / 45) % 8]; }

  // ---------------------------------------------------------------- datos de base
  var VOLCANES = [], POBLADOS = [];

  // ---------------------------------------------------------------- ejemplos
  /* Carga medida en 22 sitios (este y norte UTM 17S en m, kg/m²): Eychenne et al. (2022), tabla 2, CC BY 4.0. */
  var TUNGURAHUA_2006 = "# Tungurahua, agosto de 2006: este, norte, kg/m² (Eychenne et al., 2022, tabla 2, CC BY 4.0)\n" +
    "776681,9841976,29.1\n776416,9839600,100.2\n768261,9849616,2.7\n767139,9843956,10.3\n771469,9839734,37.2\n770323,9838700,27.0\n" +
    "769701,9841314,25.9\n766408,9848198,6.3\n765393,9838940,14.4\n765203,9843728,6.7\n766895,9841782,13.8\n768190,9841254,20.0\n" +
    "775412,9837718,63.5\n769533,9837938,22.4\n766750,9835702,7.8\n770009,9834660,13.4\n768594,9833600,7.0\n767830,9832468,5.0\n" +
    "770958,9833310,9.3\n773566,9833020,15.4\n771414,9835712,17.0\n773510,9835168,23.9";
  /* Cada ejemplo dice qué valores vienen de la publicación y cuáles son supuestos.
     Coordenadas y cotas de los volcanes: Global Volcanism Program (2020). */
  var EJEMPLOS = {
    reventador2002: {
      nota: "Hall et al. (2004): columna de 16 a 17 km, unos 300 millones de m³ de ceniza, viento hacia el oeste-suroeste y el suroeste a 30–45 km/h por debajo de 16 km y hacia el este por encima. Se tomó 17 km sobre el nivel del mar. Son supuestos la densidad del depósito, el tamaño de grano, la rapidez del viento sobre 16 km, la forma de la columna y la difusión. Observado: 1 a 5 mm en Quito y hasta 3 cm en Oyacachi.",
      volcan: "Reventador", H: 17000, modo: "volumen", V: 0.3, rhoDep: 1000, phiMed: 2, phiSig: 2,
      viento: [{ z: 0, v: 10, dir: 247.5 }, { z: 16000, v: 10, dir: 247.5 }, { z: 16500, v: 10, dir: 90 }, { z: 25000, v: 10, dir: 90 }],
      alfa: 3, beta: 2, K: 1000, FTT: 3600, zp: 2800
    },
    tungurahua2006: {
      nota: "Eychenne et al. (2012): columna de 16 a 18 km sobre el cráter, dispersada hacia el oeste. Se tomó 17 km sobre el cráter. La masa (2 × 10¹⁰ kg), el tamaño de grano, el viento y la difusión salen de ajustar esta herramienta a las 22 cargas medidas en el campo que publican Eychenne et al. (2022, tabla 2); ver Metodología, sección 9. El viento de 5 m/s es el que mejor reproduce el depósito, no uno medido. La desviación de 3 φ y la forma de la columna son supuestos: el depósito real es bimodal porque se mezcló ceniza fina de los flujos piroclásticos, cosa que este modelo no representa.",
      volcan: "Tungurahua", H: 22000, modo: "masa", M: 2e10, rhoDep: 1000, phiMed: -0.4, phiSig: 3,
      viento: [{ z: 0, v: 5.2, dir: 277 }, { z: 25000, v: 5.2, dir: 277 }],
      alfa: 3, beta: 2, K: 1900, FTT: 3600, zp: 3000,
      medidas: { coord: "utm", medida: "kgm2", z: 3000, criterio: "chi2", libres: ["M", "K", "phiMed", "vFactor", "dDir"], texto: TUNGURAHUA_2006 }
    },
    pululahua: {
      nota: "Parámetros ajustados con esta herramienta (chi cuadrado de Tephra2) a los 71 espesores de campo de Volentik et al. (2010) que publicaron Constantinescu et al. (2021), con la columna fija en 25 km, viento débil del noreste y depósito de 1000 kg/m³ (ver Metodología, sección 9). El mapa usa los parámetros redondeados y el centro del GVP, a 2,73 km del centro supuesto en el ajuste. La masa que sale, 1.8 × 10¹¹ kg, cae en el rango de 1.5 a 5 × 10¹¹ kg de Constantinescu et al. (2021), pero por debajo de los 4.5 ± 1.5 × 10¹¹ kg de Volentik et al. (2010). K quedó en el límite del ajuste: cerca del cráter el depósito es más ancho que lo que da una columna vertical, como se espera de una nube paraguas.",
      volcan: "Pululahua", H: 25000, modo: "masa", M: 1.8e11, rhoDep: 1000, phiMed: -1.3, phiSig: 1.8,
      viento: [{ z: 0, v: 2, dir: 225 }, { z: 30000, v: 2, dir: 225 }],
      alfa: 2, beta: 2, K: 100000, FTT: 2000, zp: 2500
    }
  };

  function inicial() {
    return {
      // Escenario de partida: valores redondos para que siempre haya algo que calcular. El informe dice cuáles no se cambiaron.
      v: 2, puesto: {}, sel: 0, volcan: "Reventador", lon: -77.656, lat: -0.077, zv: 3562,
      H: 10000, modo: "mastin", M: 1e10, V: 0.01, dur: 60,
      phiMed: 2, phiSig: 2, phiMin: -6, phiMax: 10,
      conv: "hacia", viento: [{ z: 0, v: 10, dir: 270 }, { z: 30000, v: 10, dir: 270 }], vientoFuente: "",
      alfa: 3, beta: 2, K: 1000, C: 0.04, FTT: 3600, rhoLit: 2600, rhoPum: 1000, rhoDep: 1000, zp: 2800, pasos: 50,
      capa: "espesor", ext: 0.1, res: 121, ejemplo: "",
      sitios: [],
      unc: { H: 2000, M: 3, med: 1, sig: 0.5, K: 3, v: 30, dir: 20, n: 300, umbral: 1 },
      ajuste: { coord: "geo", medida: "cm", z: 2500, texto: "", libres: ["M", "H", "K", "phiMed"], criterio: "log" }
    };
  }
  var S = inicial();

  var sesion = "", errorEstado = "";
  function almacen() { return sesion ? sessionStorage : localStorage; }
  function clave() { return CLAVE + sesion; }
  function guardar() {
    try {
      if (!sesion && !Object.keys(S.puesto).length && !S.ajuste.texto.trim()) {
        if (origen || guardadoAqui) almacen().removeItem(clave());
        return;
      }
      almacen().setItem(clave(), JSON.stringify(S));
      guardadoAqui = true;
    } catch (e) { nota("No se pudo guardar en este navegador."); }
  }
  var guardadoAqui = false;
  // La misma validación para los datos persistidos y para los recibidos por enlace.
  function valido(s) {
    if (!s || !Number.isFinite(s.lon) || !Number.isFinite(s.lat) || !Number.isFinite(s.zv) ||
        !Number.isFinite(s.H) || !Array.isArray(s.viento) || !Array.isArray(s.sitios)) return false;
    var q = inicial();
    Object.keys(q).concat(["caso", "ajustado"]).forEach(function (k) {
      if (Object.hasOwn(s, k)) q[k] = s[k];
    });
    function dentro(c, o) {
      var e = $(c[0]), x = o[c[1]];
      return Number.isFinite(x) && (!e.min || x >= +e.min) && (!e.max || x <= +e.max);
    }
    function opcion(id, valor) { return (typeof valor === "string" || typeof valor === "number") && Array.from($(id).options).some(function (o) { return o.value === String(valor); }); }
    var a = q.ajuste, u = q.unc;
    if (!a || !u || !q.puesto || typeof q.puesto !== "object" || Array.isArray(q.puesto) ||
        !CAMPOS.every(function (c) { return dentro(c, q); }) || q.H <= q.zv + 200 ||
        !masaFinita(q) || !UNC.every(function (c) { return dentro(c, u); }) || !dentro(["d-z", "z"], a) ||
        !Number.isInteger(q.sel) || q.sel < 0 || typeof q.volcan !== "string" || typeof q.vientoFuente !== "string" ||
        typeof q.ejemplo !== "string" || (q.ejemplo && !Object.hasOwn(EJEMPLOS, q.ejemplo)) ||
        (q.caso && !Object.hasOwn(EJEMPLOS, q.caso)) || typeof a.texto !== "string" ||
        !Array.isArray(a.libres) || !a.libres.every(function (k) { return typeof k === "string" && Object.hasOwn(MO.AJUSTABLES, k); }) ||
        a.libres.length !== new Set(a.libres).size || ![q.pasos, q.res, q.ext, u.n].every(Number.isFinite) ||
        ![["a-pasos", q.pasos], ["m-res", q.res], ["m-ext", q.ext], ["u-n", u.n], ["e-modo", q.modo],
          ["m-capa", q.capa], ["w-conv", q.conv], ["d-coord", a.coord], ["d-medida", a.medida], ["d-criterio", a.criterio]]
          .every(function (c) { return opcion(c[0], c[1]); })) return false;
    if (!q.viento.length || !q.viento.every(function (w) {
      return w && Number.isFinite(w.z) && Number.isFinite(w.v) && w.v >= 0 && Number.isFinite(w.dir);
    }) || !q.sitios.every(function (x) {
      return x && typeof x.nombre === "string" && Number.isFinite(x.lat) && Number.isFinite(x.lon) &&
        LE.enElMapa(x.lat, x.lon) && (x.z === null || Number.isFinite(x.z));
    })) return false;
    q.sitios.forEach(function (x) { if (x.z === null) x.z = q.zp; });
    if (q.capa === "prob") q.capa = "espesor";
    q.caso = q.caso || q.ejemplo;
    // Tungurahua 2006 cambió de valores: lo guardado con los anteriores conserva sus números y deja de llamarse caso publicado.
    if (q.ejemplo === "tungurahua2006" && q.modo === "volumen") q.ejemplo = "";
    return q;
  }
  function todoPuesto() { S.v = 2; S.puesto = { volcan: 1, H: 1, masa: 1, grano: 1, viento: 1 }; }
  var DE = { "v-lon": "volcan", "v-lat": "volcan", "v-zv": "volcan", "e-H": "H", "e-M": "masa", "e-V": "masa", "e-dur": "masa", "g-med": "grano", "g-sig": "grano" };
  function cargarEstado() {
    var h = location.hash.match(/^#e=(.*)$/);
    if (h) {
      try {
        var s = JSON.parse(decodeURIComponent(escape(atob(h[1])))), q = valido(s);
        if (q) {
          S = q; if (s.v !== 2) todoPuesto();
          sesion = "-enlace-" + Date.now();
          history.replaceState({ ceniza: sesion }, "", location.pathname + location.search + "#escenario");
          guardar(); return "enlace";
        }
      } catch (e) { /* enlace dañado */ }
      errorEstado = "No se pudo leer el enlace. Se mantiene el escenario local.";
    }
    var id = history.state && history.state.ceniza;
    if (/^-enlace-\d+$/.test(id)) sesion = id;
    try {
      var g = JSON.parse(almacen().getItem(clave())), estado = valido(g);
      if (estado && !(g.v !== 2 && g.ejemplo === "reventador2002")) {
        S = estado; if (g.v !== 2) todoPuesto(); return sesion ? "enlace" : "guardado";
      }
      if (g && !estado) errorEstado = "Los datos guardados tienen valores inválidos. Revisa el escenario antes de editar.";
    } catch (e) { /* sin almacenamiento */ }
    return null;
  }
  // Cada entrada del historial dice a qué escenario pertenece; vacío es el propio.
  function marcarEntrada() { history.replaceState({ ceniza: sesion }, ""); }
  window.addEventListener("popstate", function () {
    if (/^#e=/.test(location.hash)) location.reload();
    // Un ancla escrita en la dirección crea una entrada sin marca: sigue siendo este escenario.
    else if (!history.state || typeof history.state.ceniza !== "string") marcarEntrada();
    else if (history.state.ceniza !== sesion) location.reload();
  });

  // ---------------------------------------------------------------- pestañas
  function abrir(panel, sinPaso) {
    document.querySelectorAll(".pestanas button").forEach(function (x) {
      var activo = x.dataset.panel === panel;
      x.classList.toggle("activa", activo); x.setAttribute("aria-selected", activo ? "true" : "false");
    });
    document.querySelectorAll(".panel").forEach(function (x) { x.classList.toggle("activo", x.id === panel); });
    Marco.detalle(panel, sinPaso);
    if (panel === "viento") dibujarViento();
    // El mapa se crea al abrirlo: hasta entonces no se pide nada a otros sitios.
    if (panel === "escenario") { if (!mapa) { iniciarMapa(); if (MALLA) { pintarCapa(); pintarVolcan(); pintarSitios(); pintarDatos(); } } setTimeout(function () { mapa.invalidateSize(); encuadrarMapa(); }, 50); }
    if (panel === "sitios") tablaSitios();
    if (panel === "metodologia" && window.METODO && !$("metodo").dataset.listo) {
      window.METODO.render($("metodo")); $("metodo").dataset.listo = "1";
    }
  }
  document.querySelectorAll(".pestanas button").forEach(function (b) { b.addEventListener("click", function () { abrir(b.dataset.panel); }); });

  // ---------------------------------------------------------------- parámetros del modelo
  function masaEfectiva() {
    if (S.modo === "volumen") return S.V * 1e9 * S.rhoDep;
    if (S.modo === "mastin") return MO.masaMastin((S.H - S.zv) / 1000, S.dur * 60);
    return S.M;
  }
  function params() {
    return { zv: S.zv, H: S.H, alfa: S.alfa, beta: S.beta, M: masaEfectiva(), phiMin: S.phiMin, phiMax: S.phiMax,
      phiMed: S.phiMed, phiSig: S.phiSig, C: S.C, K: S.K, FTT: S.FTT, rhoLit: S.rhoLit, rhoPum: S.rhoPum,
      nCol: S.pasos, nPart: S.pasos };
  }
  function perfil() { return T.extenderHaciaAbajo(T.desenrollarDirecciones(S.viento)); }
  function proyeccion() { return G.Proyeccion(S.lon, S.lat); }
  function lonMapa(lon) { return S.lon + G.longitud(lon - S.lon); }
  function aMm(carga) { return carga / S.rhoDep * 1000; }

  // ---------------------------------------------------------------- formulario
  var CAMPOS = [
    ["v-lon", "lon"], ["v-lat", "lat"], ["v-zv", "zv"], ["e-H", "H"], ["e-M", "M"], ["e-V", "V"], ["e-dur", "dur"],
    ["g-med", "phiMed"], ["g-sig", "phiSig"], ["a-alfa", "alfa"], ["a-beta", "beta"], ["a-K", "K"], ["a-C", "C"],
    ["a-FTT", "FTT"], ["a-rhoLit", "rhoLit"], ["a-rhoPum", "rhoPum"], ["a-rhoDep", "rhoDep"], ["a-phiMin", "phiMin"],
    ["a-phiMax", "phiMax"], ["a-zp", "zp"]
  ];
  var UNC = [["u-H", "H"], ["u-M", "M"], ["u-med", "med"], ["u-sig", "sig"], ["u-K", "K"], ["u-v", "v"], ["u-dir", "dir"], ["u-umbral", "umbral"]];
  function llenar() {
    CAMPOS.forEach(function (c) { $(c[0]).value = S[c[1]]; $(c[0]).classList.remove("invalido"); });
    UNC.forEach(function (c) { $(c[0]).value = S.unc[c[1]]; });
    $("u-n").value = String(S.unc.n);
    $("e-modo").value = S.modo; $("w-conv").value = S.conv; $("a-pasos").value = String(S.pasos);
    $("m-capa").value = S.capa; $("m-ext").value = String(S.ext); $("m-res").value = String(S.res);
    $("x-ejemplo").value = S.ejemplo || "";
    $("x-ejemplo-nota").textContent = S.ejemplo && EJEMPLOS[S.ejemplo] ? EJEMPLOS[S.ejemplo].nota : "";
    $("v-volcan").value = VOLCANES.some(function (v) { return v.nombre === S.volcan; }) ? S.volcan : "";
    modoMasa(); tablaViento(); llenarAjuste();
  }
  function validarCampo(id, v) {
    var e = $(id), min = parseFloat(e.min), max = parseFloat(e.max);
    var ok = isFinite(v) && !(isFinite(min) && v < min) && !(isFinite(max) && v > max);
    e.classList.toggle("invalido", !ok);
    return ok;
  }
  function masaFinita(o) {
    return Number.isFinite(o.V * 1e9 * o.rhoDep) &&
      Number.isFinite(MO.masaMastin((o.H - o.zv) / 1000, o.dur * 60));
  }
  function leerFormulario() {
    var ok = true, nuevos = {};
    CAMPOS.forEach(function (c) {
      var v = num(c[0]);
      if (validarCampo(c[0], v)) nuevos[c[1]] = v; else ok = false;
    });
    if (nuevos.H <= nuevos.zv + 200) { $("e-H").classList.add("invalido"); ok = false; }
    if (nuevos.phiMax <= nuevos.phiMin + 1) { $("a-phiMax").classList.add("invalido"); ok = false; }
    if (ok && !masaFinita(nuevos)) {
      $(!Number.isFinite(nuevos.V * 1e9 * nuevos.rhoDep) ? "e-V" : "e-dur").classList.add("invalido"); ok = false;
    }
    if (ok) Object.assign(S, nuevos);
    else nota("Revisa los campos marcados. Se conserva el último escenario válido.");
    return ok;
  }
  function modoMasa() {
    $("campo-M").classList.toggle("oculto", S.modo !== "masa");
    $("campo-V").classList.toggle("oculto", S.modo !== "volumen");
    $("campo-dur").classList.toggle("oculto", S.modo !== "mastin");
    cifrasErupcion();
  }
  function cifrasErupcion() {
    var M = masaEfectiva(), hs = (S.H - S.zv) / 1000, h = "";
    h += "<div class='cifra destacada'><span>Masa que entra al modelo</span><b>" + cient(M) + "</b> <small>kg</small></div>";
    h += "<div class='cifra'><span>Volumen del depósito (" + S.rhoDep + " kg/m³)</span><b>" + cient(M / S.rhoDep / 1e9, 2) + "</b> <small>km³</small></div>";
    h += "<div class='cifra'><span>Columna sobre el cráter</span><b>" + (isFinite(hs) ? hs.toFixed(1) : "—") + "</b> <small>km</small></div>";
    if (hs > 0) {
      var q = MO.caudalMastin(hs) * MO.RHO_DRE;
      h += "<div class='cifra'><span>Tasa de emisión según la altura (Mastin et al., 2009)</span><b>" + cient(q) + "</b> <small>kg/s</small></div>";
      if (S.modo !== "mastin") h += "<div class='cifra'><span>Duración que implica esa tasa</span><b>" + duracionTxt(M / q) + "</b></div>";
    }
    $("e-cifras").innerHTML = h;
    $("g-nota").textContent = "Mediana de " + diametroTxt(S.phiMed) + ". La distribución es normal en φ entre " + S.phiMin + " φ (" + diametroTxt(S.phiMin) + ") y " + S.phiMax + " φ (" + diametroTxt(S.phiMax) + ").";
  }
  function diametroTxt(phi) { var mm = Math.pow(2, -phi); return mm >= 1 ? (+mm.toPrecision(3)) + " mm" : (+(mm * 1000).toPrecision(3)) + " µm"; }
  function duracionTxt(s) {
    if (!isFinite(s)) return "—";
    if (s < 3600) return Math.round(s / 60) + " min";
    if (s < 48 * 3600) return (s / 3600).toFixed(1) + " h";
    return (s / 86400).toFixed(1) + " días";
  }

  CAMPOS.forEach(function (c) { $(c[0]).addEventListener("input", function () {
    if (!leerFormulario()) return;
    S.ejemplo = ""; S.puesto[DE[c[0]] || "parametros"] = 1;
    if (DE[c[0]] === "volcan") {
      S.volcan = ""; $("v-volcan").value = ""; S.vientoFuente = "";
      if (!S.puesto.sitio) poblados();
    }
    recalcular();
  }); });
  $("e-modo").addEventListener("change", function () { S.modo = $("e-modo").value; S.puesto.masa = 1; S.ejemplo = ""; modoMasa(); recalcular(); });
  $("a-pasos").addEventListener("change", function () { S.pasos = +$("a-pasos").value; S.puesto.parametros = 1; recalcular(); });
  $("m-capa").addEventListener("change", function () {
    S.capa = $("m-capa").value;
    if (S.capa === "prob" && !PROB) { sinProbabilidad(); nota("Primero calcula el mapa de probabilidad en Tu sitio."); }
    pintarCapa(); guardar();
  });
  $("m-ext").addEventListener("change", function () { S.ext = +$("m-ext").value; recalcular(); });
  $("m-res").addEventListener("change", function () { S.res = +$("m-res").value; recalcular(); });
  UNC.forEach(function (c) { $(c[0]).addEventListener("input", function () {
    var v = num(c[0]);
    if (validarCampo(c[0], v)) { S.unc[c[1]] = v; S.puesto.incertidumbre = 1; guardar(); }
    invalidarMC(); tablaSitios(); pintarCapa();
  }); });
  $("u-n").addEventListener("change", function () {
    S.unc.n = +$("u-n").value; S.puesto.incertidumbre = 1; invalidarMC(); tablaSitios(); pintarCapa(); guardar();
  });

  $("v-volcan").addEventListener("change", function () {
    var v = VOLCANES.filter(function (x) { return x.nombre === $("v-volcan").value; })[0];
    if (!v) return;
    S.volcan = v.nombre; S.lon = v.lon; S.lat = v.lat; S.zv = v.cota; S.ejemplo = ""; S.puesto.volcan = 1; S.vientoFuente = "";
    if (S.H <= S.zv + 200) {
      S.H = S.zv + 8000; delete S.puesto.H;
      nota("La columna quedaba bajo el mínimo. Se usaron 8 km sobre el cráter. Revisa la altura.");
    }
    llenar(); if (!S.puesto.sitio) poblados(); recalcular(true);
  });
  $("x-ejemplo").addEventListener("change", function () {
    var k = $("x-ejemplo").value;
    if (k) aplicarEjemplo(k);
  });
  function aplicarEjemplo(k) {
    var e = EJEMPLOS[k], v = VOLCANES.filter(function (x) { return x.nombre === e.volcan; })[0];
    var base = inicial();
    var conservar = S.puesto.sitio;
    S = Object.assign(base, { sitios: S.sitios, sel: S.sel, unc: S.unc, ajuste: S.ajuste });
    Object.keys(e).forEach(function (c) { if (c !== "nota" && c !== "volcan" && c !== "medidas") S[c] = JSON.parse(JSON.stringify(e[c])); });
    if (v) { S.volcan = v.nombre; S.lon = v.lon; S.lat = v.lat; S.zv = v.cota; }
    // Las medidas publicadas entran solo si no hay otras pegadas; las de otro caso publicado se retiran.
    if (!S.ajuste.texto.trim() || S.ajuste.texto === TUNGURAHUA_2006) {
      if (e.medidas) S.ajuste = Object.assign({}, S.ajuste, JSON.parse(JSON.stringify(e.medidas)), { sintetico: false });
      else if (S.ajuste.texto) S.ajuste = Object.assign({}, S.ajuste, { texto: "", sintetico: false });
    }
    S.caso = S.ejemplo = k; S.vientoFuente = ""; todoPuesto(); if (conservar) S.puesto.sitio = 1;
    llenar(); if (!conservar) poblados(); recalcular(true);
  }

  // ---------------------------------------------------------------- viento
  function dirMostrada(d) { return S.conv === "hacia" ? d : (d + 180) % 360; }
  function dirInterna(d) { return S.conv === "hacia" ? d : (d + 180) % 360; }
  function tablaViento() {
    var tb = $("w-tabla").querySelector("tbody");
    S.viento.sort(function (a, b) { return a.z - b.z; });
    tb.innerHTML = S.viento.map(function (w, i) {
      return "<tr><td><input type='number' data-i='" + i + "' data-c='z' aria-label='Altura en m, nivel " + (i + 1) + "' min='0' max='60000' step='100' value='" + w.z + "'></td>" +
        "<td><input type='number' data-i='" + i + "' data-c='v' aria-label='Rapidez en m/s, nivel " + (i + 1) + "' min='0' max='150' step='0.5' value='" + (+w.v.toFixed(2)) + "'></td>" +
        "<td><input type='number' data-i='" + i + "' data-c='dir' aria-label='Dirección en grados, nivel " + (i + 1) + "' min='0' max='360' step='1' value='" + (+((dirMostrada(w.dir) % 360 + 360) % 360).toFixed(1)) + "'></td>" +
        "<td><button type='button' class='boton suave mini' data-quitar='" + i + "' aria-label='Quitar nivel'>×</button></td></tr>";
    }).join("");
    $("w-estado").innerHTML = S.vientoFuente ? esc(S.vientoFuente) + ". Datos: <a href='https://open-meteo.com/' rel='noopener'>Open-Meteo</a> (CC BY 4.0), modelo GFS de la NOAA." : "";
    dibujarViento();
  }
  $("w-tabla").addEventListener("change", function (ev) {
    var t = ev.target;
    if (t.dataset.i === undefined) return;
    var v = N.numero(t.value);
    if (!Number.isFinite(v)) { tablaViento(); nota("Falta un valor del viento."); return; }
    if (t.dataset.c !== "dir" && (v < +t.min || v > +t.max)) { tablaViento(); nota("Valor de viento fuera del intervalo indicado."); return; }
    if (t.dataset.c === "z" && S.viento.some(function (w, i) { return i !== +t.dataset.i && w.z === v; })) { tablaViento(); nota("Ya hay viento para esa altura."); return; }
    var w = S.viento[+t.dataset.i];
    if (t.dataset.c === "dir") w.dir = dirInterna(v); else w[t.dataset.c] = v; S.puesto.viento = 1;
    S.vientoFuente = ""; S.ejemplo = "";
    tablaViento(); recalcular();
  });
  $("w-tabla").addEventListener("click", function (ev) {
    var i = ev.target.dataset.quitar;
    if (i === undefined) return;
    if (S.viento.length < 2) { nota("El perfil necesita al menos un nivel."); return; }
    S.viento.splice(+i, 1); S.puesto.viento = 1; S.vientoFuente = ""; S.ejemplo = ""; tablaViento(); recalcular();
  });
  $("w-conv").addEventListener("change", function () { S.conv = $("w-conv").value; tablaViento(); guardar(); });
  $("w-agregar").addEventListener("click", function () {
    var u = S.viento[S.viento.length - 1] || { z: 0, v: 10, dir: 270 };
    S.viento.push({ z: u.z + 3000, v: u.v, dir: u.dir }); S.puesto.viento = 1; S.vientoFuente = ""; S.ejemplo = ""; tablaViento(); recalcular();
  });
  $("w-uniforme").addEventListener("click", function () {
    var u = S.viento[0] || { v: 10, dir: 270 };
    S.viento = [{ z: 0, v: u.v, dir: u.dir }, { z: Math.max(30000, S.H + 2000), v: u.v, dir: u.dir }];
    S.vientoFuente = ""; S.puesto.viento = 1; S.ejemplo = ""; tablaViento(); recalcular();
  });
  function dibujarViento() {
    if (!S.viento.length) return;
    GR.viento($("g-viento"), perfil().map(function (w) { return { z: w.z, v: w.v, dir: w.dir }; }), S.zv, S.H);
  }

  var NIVELES_HPA = window.METEO.NIVELES_HPA, perfilOpenMeteo = window.METEO.perfilOpenMeteo;
  (function () {
    var d = new Date(); d.setUTCMinutes(0, 0, 0);
    $("w-fecha").value = d.toISOString().slice(0, 13) + ":00";
  })();
  $("w-traer").addEventListener("click", function () {
    var f = $("w-fecha").value;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}/.test(f)) { $("w-estado").textContent = "Elige una fecha y hora."; return; }
    var hora = f.slice(0, 13) + ":00", vars = [];
    NIVELES_HPA.forEach(function (p) { vars.push("wind_speed_" + p + "hPa", "wind_direction_" + p + "hPa", "geopotential_height_" + p + "hPa"); });
    var url = "https://api.open-meteo.com/v1/gfs?latitude=" + S.lat.toFixed(4) + "&longitude=" + S.lon.toFixed(4) +
      "&hourly=" + vars.join(",") + "&wind_speed_unit=ms&timezone=GMT&start_hour=" + hora + "&end_hour=" + hora;
    var consulta = ++peticionViento;
    $("w-estado").textContent = "Consultando…";
    fetch(url).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
      if (consulta !== peticionViento) return;
      if (!res.ok || res.j.error) throw new Error(res.j.reason || "respuesta no válida");
      var niveles = perfilOpenMeteo(res.j);
      if (niveles.length < 3) throw new Error("no hay datos para esa hora");
      S.viento = niveles; S.ejemplo = ""; S.puesto.viento = 1;
      S.vientoFuente = "Viento del " + hora.replace("T", " a las ") + " UTC sobre " + (S.volcan || "el centro de emisión");
      tablaViento(); recalcular();
    }).catch(function (e) {
      Marco.aviso("No se pudo traer el viento."); $("w-estado").textContent = "No se pudo traer el viento (" + e.message + "). Open-Meteo guarda los pronósticos de GFS de los últimos meses y de los próximos 16 días.";
    });
  });

  // ---------------------------------------------------------------- trabajador
  var trabajador = null, pendientes = {}, sigId = 1;
  var RUTA_TRABAJADOR = "js/trabajador.js" + new URL(document.currentScript.src).search;
  try { trabajador = new Worker(RUTA_TRABAJADOR); } catch (e) { trabajador = null; }
  if (trabajador) {
    trabajador.onmessage = function (ev) {
      var m = ev.data, cb = pendientes[m.id];
      if (!cb) return;
      if (m.avance !== undefined || m.evaluaciones !== undefined) { if (cb.avance) cb.avance(m); return; }
      delete pendientes[m.id];
      if (m.error) cb.error(m.error); else cb.ok(m.resultado);
    };
    trabajador.onerror = function () {
      trabajador = null;
      var trabajos = pendientes; pendientes = {};
      Object.keys(trabajos).forEach(function (k) { trabajos[k].error("El cálculo en segundo plano se interrumpió. Vuelve a intentarlo."); });
    };
  }
  /* Corre un cálculo en el trabajador o, si no hay, en la página. */
  function calcular(msg, ok, error, avance) {
    if (trabajador) {
      var id = sigId++;
      msg.id = id; pendientes[id] = { ok: ok, error: error, avance: avance };
      trabajador.postMessage(msg);
      return id;
    }
    setTimeout(function () {
      try {
        var r;
        if (msg.tipo === "malla") {
          var Tab = T.preparar(msg.p, msg.perfil), lim = msg.lim || MO.limitesAuto(Tab, msg.zp, msg.corte, msg.maxKm);
          var ml = MO.malla(Tab, lim, msg.nx, msg.ny, msg.zp);
          r = { malla: ml, lim: lim, masaMalla: MO.masaEnRectangulo(Tab, msg.zp, lim) };
        } else if (msg.tipo === "mcSitios") r = MO.monteCarloSitios(msg.p, msg.perfil, msg.rangos, msg.sitios, msg.n, msg.semilla);
        else if (msg.tipo === "mcMalla") r = MO.monteCarloMalla(msg.p, msg.perfil, msg.rangos, msg.lim, msg.nx, msg.ny, msg.zp, msg.umbral, msg.n, msg.semilla);
        else if (msg.tipo === "ajuste") r = MO.ajustar(msg.p, msg.perfil, msg.puntos, msg.libres, msg.criterio, {});
        ok(r);
      } catch (e) { error(String(e.message || e)); }
    }, 20);
    return 0;
  }

  // ---------------------------------------------------------------- mapa
  var mapa, capaImagen = null, capaIso, capaVolcan, capaSitios, leyenda, capaPunto;
  var MALLA = null, PROB = null, ultimaPeticion = 0, modo = null;
  function iniciarMapa() {
    mapa = L.map("mapa", { zoomControl: true }).setView([S.lat, S.lon], 8);
    var bases = {
      "Topográfico (OpenTopoMap)": L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 17, attribution: "Mapa &copy; OpenTopoMap (CC-BY-SA), datos &copy; OpenStreetMap" }),
      "OpenStreetMap": L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; colaboradores de OpenStreetMap" }),
      "Satélite (Esri)": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Imágenes &copy; Esri, Maxar, Earthstar Geographics" })
    };
    bases["Topográfico (OpenTopoMap)"].addTo(mapa);
    mapa.createPane("ceniza"); mapa.getPane("ceniza").style.zIndex = 350; mapa.getPane("ceniza").style.pointerEvents = "none";
    capaIso = L.layerGroup().addTo(mapa);
    capaVolcan = L.layerGroup().addTo(mapa);
    capaSitios = L.layerGroup().addTo(mapa);
    capaPunto = L.layerGroup().addTo(mapa);
    L.control.layers(bases, { "Isopacas": capaIso, "Sitios": capaSitios }, { collapsed: true }).addTo(mapa);
    L.control.scale({ imperial: false }).addTo(mapa);
    leyenda = L.control({ position: "bottomright" });
    leyenda.onAdd = function () { var d = L.DomUtil.create("div", "leyenda-mapa"); d.id = "leyenda"; return d; };
    leyenda.addTo(mapa);
    mapa.on("click", clicMapa);
  }
  function terminarModo() {
    modo = null; $("mapa").classList.remove("modo-activo");
    $("m-nota").textContent = "Toca el mapa para ver la ceniza en ese punto.";
  }
  $("v-mover").addEventListener("click", function () {
    abrir("escenario"); modo = "volcan"; $("mapa").classList.add("modo-activo");
    $("m-nota").textContent = "Toca el mapa donde está el centro de emisión.";
  });
  $("s-clic").addEventListener("click", function () {
    abrir("escenario");
    modo = "sitio"; $("mapa").classList.add("modo-activo");
    $("m-nota").textContent = "Toca el mapa donde quieres el sitio.";
  });
  function clicMapa(e) {
    var lon = G.longitud(e.latlng.lng), lat = e.latlng.lat;
    if (modo === "volcan") {
      S.lon = +lon.toFixed(4); S.lat = +lat.toFixed(4); S.volcan = ""; S.ejemplo = ""; S.puesto.volcan = 1; S.vientoFuente = ""; if (!S.puesto.sitio) poblados();
      terminarModo(); llenar(); recalcular(true);
      nota("Revisa la cota del centro de emisión; no se toma del mapa.");
      return;
    }
    if (modo === "sitio") {
      S.sitios.push({ nombre: "Sitio " + (S.sitios.length + 1), lat: +lat.toFixed(4), lon: +lon.toFixed(4), z: S.zp }); S.sel = S.sitios.length - 1; S.puesto.sitio = 1;
      terminarModo(); pintarSitios(); MC = null; tablaSitios(); guardar();
      nota("Sitio agregado. Puedes cambiarle el nombre y la cota en Tu sitio.");
      return;
    }
    consultar(lon, lat);
  }

  function consultar(lon, lat) {
    var P = proyeccion(), q = P.aKm(lon, lat), p = params();
    var Tab;
    try { Tab = T.preparar(p, perfil()); } catch (err) { return; }
    var por = new Array(Tab.nPart).fill(0);
    var c = T.carga(Tab, q[1] * 1000, q[0] * 1000, S.zp, por);
    var rd = G.rumboDistancia(S.lon, S.lat, lon, lat);
    capaPunto.clearLayers();
    L.circleMarker([lat, lonMapa(lon)], { radius: 6, color: "#111", weight: 2, fillColor: "#fff", fillOpacity: 0.9 }).addTo(capaPunto);
    var h = "<h3>Punto consultado</h3><div class='cifras'>" +
      "<div class='cifra destacada'><span>Espesor</span><b>" + espesorTxt(aMm(c)) + "</b></div>" +
      "<div class='cifra'><span>Carga</span><b>" + cargaTxt(c) + "</b></div>" +
      "<div class='cifra'><span>Distancia al centro de emisión</span><b>" + rd.d.toFixed(1) + "</b> <small>km al " + rumboTxt(rd.az) + "</small></div></div>" +
      "<p class='nota'>A la cota del terreno del mapa (" + S.zp + " m). Lat " + lat.toFixed(4) + ", lon " + lon.toFixed(4) + ".</p>" +
      "<div class='grafico-cont' id='g-granos'></div>";
    $("r-punto").innerHTML = h;
    if (c > 1e-9) GR.granos($("g-granos"), Tab.filas.map(function (f) { return f.phi; }), por);
  }

  var calculando = false, pendiente = null, temporizador = null, peticionViento = 0;
  var revisionMC = 0, revisionAjuste = 0;
  function sinProbabilidad() {
    PROB = null;
    if (S.capa === "prob") S.capa = $("m-capa").value = "espesor";
  }
  function invalidarMC() { revisionMC++; MC = null; SEL = -1; sinProbabilidad(); }
  function recalcular(encuadrar) {
    ++ultimaPeticion; ++peticionViento;
    invalidarMC(); MALLA = ISO = null;
    $("r-cifras").textContent = "Calculando…"; $("r-punto").textContent = $("r-avisos").textContent = "";
    if (mapa) { capaPunto.clearLayers(); capaSitios.clearLayers(); capaVolcan.clearLayers(); $("leyenda").textContent = ""; pintarCapa(); }
    actualizarDatos(); tablaSitios(); guardar(); dibujarViento(); cifrasErupcion();
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { lanzar(encuadrar); }, 120);
    if (Marco.vista() === "informe") Marco.refrescar();
  }
  function lanzar(encuadrar) {
    if (!S.viento.length) return;
    if (calculando) { pendiente = { encuadrar: !!encuadrar || !!(pendiente && pendiente.encuadrar) }; return; }
    var p = params();
    if (!(p.M > 0) || !(p.H > p.zv)) return;
    calculando = true;
    var id = ultimaPeticion;
    $("r-cifras").classList.add("cargando"); Marco.refrescar();
    PROB = null; MC = null;
    calcular({ tipo: "malla", p: p, perfil: perfil(), zp: S.zp, corte: S.ext * S.rhoDep / 1000, maxKm: 750, nx: S.res, ny: S.res }, function (r) {
      calculando = false;
      $("r-cifras").classList.remove("cargando");
      if (id !== ultimaPeticion) { reanudar(); return; }
      MALLA = r; MALLA.p = p;
      recortar();
      pintarCapa(); pintarVolcan(); pintarSitios(); resumen();
      if (encuadrar) encuadrarMapa();
      reanudar();
    }, function (err) {
      calculando = false; $("r-cifras").classList.remove("cargando");
      if (id !== ultimaPeticion) { reanudar(); return; }
      $("r-cifras").textContent = "";
      $("r-avisos").innerHTML = "<p class='aviso'>No se pudo calcular: " + esc(err) + "</p>"; Marco.refrescar();
    });
  }
  function reanudar() {
    if (pendiente) { var e = pendiente.encuadrar; pendiente = null; lanzar(e); }
    else Marco.refrescar();
  }
  /* Marca si la malla automática quedó recortada a 750 km del centro de emisión. */
  function recortar() { MALLA.grande = !!MALLA.lim.recortado; }
  function encuadrarMapa() {
    if (!MALLA || !mapa) return;
    var b = limitesGeo(MALLA.lim);
    mapa.fitBounds(b, { padding: [10, 10], maxZoom: 11 });
  }
  function limitesGeo(lim, medio, mallaVisible) {
    var P = proyeccion(), h = medio || 0, rejilla = mallaVisible || MALLA.malla;
    var sw = P.aGeo((lim.eMin - h * (lim.eMax - lim.eMin) / (rejilla.nx - 1)) / 1000, (lim.nMin - h * (lim.nMax - lim.nMin) / (rejilla.ny - 1)) / 1000);
    var ne = P.aGeo((lim.eMax + h * (lim.eMax - lim.eMin) / (rejilla.nx - 1)) / 1000, (lim.nMax + h * (lim.nMax - lim.nMin) / (rejilla.ny - 1)) / 1000);
    return [[sw[1], sw[0]], [ne[1], ne[0]]];
  }
  /* Valores de la capa visible, en sus unidades, y su escala. */
  function capaActual() {
    if (!MALLA) return null;
    var m = MALLA.malla;
    if (S.capa === "prob" && PROB) return { m: PROB, v: PROB.v, esc: C.PROB, unidad: "%", titulo: "Probabilidad de superar " + espesorTxt(S.unc.umbral) };
    if (S.capa === "carga") return { m: m, v: m.v, esc: { niveles: C.ESPESOR.niveles.map(function (x) { return x * S.rhoDep / 1000; }), colores: C.ESPESOR.colores }, unidad: "kg/m²", titulo: "Carga de ceniza" };
    var v = new Float64Array(m.v.length);
    for (var k = 0; k < v.length; k++) v[k] = aMm(m.v[k]);
    return { m: m, v: v, esc: C.ESPESOR, unidad: "mm", titulo: "Espesor de ceniza (" + S.rhoDep + " kg/m³)" };
  }
  function pintarCapa() {
    if (mapa && capaImagen) { mapa.removeLayer(capaImagen); capaImagen = null; }
    if (mapa) capaIso.clearLayers();
    var c = capaActual();
    if (!c) return;
    var m = c.m, cv = document.createElement("canvas"); cv.width = m.nx; cv.height = m.ny;
    var ctx = cv.getContext("2d"), img = ctx.createImageData(m.nx, m.ny), usadas = {};
    for (var k = 0; k < c.v.length; k++) {
      var cl = C.clase(c.esc, c.v[k]);
      if (cl < 0) continue;
      usadas[cl] = true;
      var col = c.esc.colores[cl];
      img.data[4 * k] = col[0]; img.data[4 * k + 1] = col[1]; img.data[4 * k + 2] = col[2]; img.data[4 * k + 3] = 205;
    }
    ctx.putImageData(img, 0, 0);
    if (mapa) capaImagen = L.imageOverlay(cv.toDataURL(), limitesGeo(m.lim, 0.5, m), { pane: "ceniza", opacity: 0.75, interactive: false, className: "img-ceniza" }).addTo(mapa);
    // Isolíneas.
    var P = proyeccion(), vm = { nx: m.nx, ny: m.ny, v: c.v };
    var niveles = c.esc.niveles.filter(function (n) { return c.v.some(function (x) { return x >= n; }); });
    ISO = { niveles: niveles, lineas: [] };
    MO.isolineas(vm, niveles).forEach(function (iso) {
      var lineas = MO.unirSegmentos(iso.segmentos).map(function (ln) {
        return ln.map(function (q) {
          var g = P.aGeo((m.lim.eMin + q[0] * m.de) / 1000, (m.lim.nMax - q[1] * m.dn) / 1000);
          return [g[1], g[0]];
        });
      });
      ISO.lineas.push({ nivel: iso.nivel, lineas: lineas });
      var txt = C.etiqueta(iso.nivel, c.unidad);
      lineas.forEach(function (ll) {
        if (!mapa || ll.length < 3) return;
        L.polyline(ll, { color: "#3b2414", weight: 1.2, opacity: 0.85, interactive: true }).bindTooltip(txt, { sticky: true }).addTo(capaIso);
      });
    });
    var lg = $("leyenda");
    if (lg) {
      var h = "<b>" + esc(c.titulo) + "</b>";
      for (var i = c.esc.niveles.length - 1; i >= 0; i--) {
        if (!usadas[i]) continue;
        var hasta = i < c.esc.niveles.length - 1 ? " a " + C.etiqueta(c.esc.niveles[i + 1], c.unidad) : " o más";
        h += "<div><i style='background:" + C.rgb(c.esc.colores[i]) + "'></i>" + C.etiqueta(c.esc.niveles[i], c.unidad) + hasta + "</div>";
      }
      lg.innerHTML = h;
    }
  }
  var ISO = null;
  function pintarVolcan() {
    if (!mapa) return;
    capaVolcan.clearLayers();
    var ic = L.divIcon({ className: "icono-volcan", html: "<svg viewBox='0 0 20 18' width='20' height='18'><path d='M1 17 L10 2 L19 17 Z'/></svg>", iconSize: [20, 18], iconAnchor: [10, 12] });
    L.marker([S.lat, S.lon], { icon: ic, keyboard: false }).bindTooltip(esc(S.volcan || "Centro de emisión")).addTo(capaVolcan);
  }
  function pintarSitios() {
    if (!mapa) return;
    capaSitios.clearLayers();
    var res = cargasSitios();
    S.sitios.forEach(function (s, i) {
      var txt = esc(s.nombre) + (res ? ": " + espesorTxt(aMm(res[i])) : "");
      L.circleMarker([s.lat, lonMapa(s.lon)], { radius: 4, color: "#1f2328", weight: 1.5, fillColor: "#fff", fillOpacity: 1 })
        .bindTooltip(txt, { direction: "top" }).addTo(capaSitios);
    });
  }

  // ---------------------------------------------------------------- resumen
  function areaSobre(m, umbralCarga) {
    var n = 0;
    for (var k = 0; k < m.v.length; k++) if (m.v[k] >= umbralCarga) n++;
    return n * m.de * m.dn / 1e6;
  }
  function alcance(m, umbralCarga) {
    // Distancia máxima desde el centro de emisión de una celda que supera el umbral.
    var d = 0;
    for (var j = 0; j < m.ny; j++) for (var i = 0; i < m.nx; i++) if (m.v[j * m.nx + i] >= umbralCarga) {
      var e = m.lim.eMin + i * m.de, n = m.lim.nMax - j * m.dn;
      d = Math.max(d, Math.hypot(e, n));
    }
    return d / 1000;
  }
  function resumen() {
    var m = MALLA.malla, p = MALLA.p, h = "", vmax = 0;
    for (var k = 0; k < m.v.length; k++) vmax = Math.max(vmax, m.v[k]);
    var c1 = S.rhoDep / 1000, c10 = S.rhoDep / 100;
    h += "<div class='cifra destacada'><span>Área con 1 mm o más</span><b>" + fmtArea(areaSobre(m, c1)) + "</b> <small>km²</small></div>";
    h += "<div class='cifra'><span>Área con 1 cm o más</span><b>" + fmtArea(areaSobre(m, c10)) + "</b> <small>km²</small></div>";
    h += "<div class='cifra'><span>Alcance de 1 mm desde el centro</span><b>" + alcance(m, c1).toFixed(0) + "</b> <small>km</small></div>";
    h += "<div class='cifra'><span>Masa que cae dentro del mapa</span><b>" + (100 * MALLA.masaMalla / p.M).toFixed(0) + "</b> <small>%</small></div>";
    $("r-cifras").innerHTML = h;
    var av = [];
    if (MALLA.masaMalla / p.M < 0.5) av.push("Más de la mitad de la masa modelada cae fuera del recuadro.");
    if (MALLA.grande) av.push("El mapa se limitó a 750 km por eje. El área y el alcance describen solo la parte visible. A más de unos 300 km la proyección local y el viento uniforme pierden validez.");
    if (S.H - S.zv < 2000) av.push("Columna baja: en penachos débiles el viento dobla la columna, cosa que este modelo no representa.");
    var t = perfil(), vtop = t.length ? t[t.length - 1].z : 0;
    if (vtop < S.H) av.push("El perfil de viento termina a " + vtop + " m; por encima se usa el último valor.");
    var zmin = Math.min.apply(null, S.viento.map(function (w) { return w.z; }));
    if (zmin > S.zv) av.push("El perfil de viento empieza a " + zmin + " m, por encima del centro de emisión; por debajo se usa el primer valor.");
    $("r-avisos").innerHTML = av.map(function (a) { return "<p class='aviso'>" + esc(a) + "</p>"; }).join("");
    if (S.sitios.length) tablaSitios();
  }
  function fmtArea(a) { return a >= 100 ? String(Math.round(a)) : String(+a.toPrecision(2)); }

  // ---------------------------------------------------------------- sitios
  function sitiosLocales() {
    var P = proyeccion();
    return S.sitios.map(function (s) { var q = P.aKm(s.lon, s.lat); return { n: q[1] * 1000, e: q[0] * 1000, z: Number.isFinite(s.z) ? s.z : S.zp }; });
  }
  var CACHE_SITIOS = null;
  function cargasSitios() {
    if (!S.sitios.length || !MALLA) return null;
    var clave = JSON.stringify([MALLA.p, perfil(), S.sitios, S.zp, S.lon, S.lat]);
    if (CACHE_SITIOS && CACHE_SITIOS.clave === clave) return CACHE_SITIOS.v;
    var Tab = T.preparar(MALLA.p, perfil());
    var v = sitiosLocales().map(function (q) { return T.carga(Tab, q.n, q.e, q.z); });
    CACHE_SITIOS = { clave: clave, v: v };
    return v;
  }
  function poblados() {
    // Poblados de Natural Earth a menos de 250 km del centro de emisión, más cerca primero.
    var lista = POBLADOS.map(function (p) {
      var rd = G.rumboDistancia(S.lon, S.lat, p.lon, p.lat);
      return { nombre: p.nombre, lat: p.lat, lon: p.lon, z: S.zp, d: rd.d };
    }).filter(function (p) { return p.d < 250; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 15);
    S.sel = 0;
    S.sitios = lista.map(function (p) { return { nombre: p.nombre, lat: p.lat, lon: p.lon, z: p.z }; });
    MC = null; pintarSitios(); tablaSitios(); guardar();
  }
  var MC = null, SEL = -1;
  function tablaSitios() {
    var cont = $("s-tabla");
    if (!S.sitios.length) { cont.innerHTML = "<p class='nota'>No hay sitios. Agrega alguno.</p>"; $("s-nota-tabla").textContent = ""; return; }
    var v = cargasSitios(), umb = S.unc.umbral;
    var h = "<div class='tabla-scroll'><table class='tabla'><thead><tr><th>Sitio</th><th class='num'>Distancia</th><th class='num'>Cota (m)</th><th class='num'>Espesor</th><th class='num'>Carga</th>";
    if (MC) h += "<th class='num'>Rango del 90 %</th><th class='num'>Prob. de superar " + esc(espesorTxt(umb)) + "</th>";
    h += "<th></th></tr></thead><tbody>";
    S.sitios.forEach(function (s, i) {
      var rd = G.rumboDistancia(S.lon, S.lat, s.lon, s.lat);
      h += "<tr data-fila='" + i + "'" + (i === SEL ? " class='sel'" : "") + "><td><input type='text' data-i='" + i + "' data-c='nombre' value='" + esc(s.nombre) + "' aria-label='Nombre'></td>" +
        "<td class='num'>" + rd.d.toFixed(0) + " km " + rumboTxt(rd.az) + "</td>" +
        "<td class='num'><input type='number' data-i='" + i + "' data-c='z' min='0' max='6500' step='10' value='" + (isFinite(s.z) ? s.z : "") + "' aria-label='Cota'></td>" +
        "<td class='num'><b>" + (v ? espesorTxt(aMm(v[i])) : "—") + "</b></td><td class='num'>" + (v ? cargaTxt(v[i]) : "—") + "</td>";
      if (MC) {
        var r = MC.sitios[i], prob = r.cargas.filter(function (c) { return aMm(c) >= umb; }).length / r.cargas.length;
        h += "<td class='num'>" + espesorTxt(aMm(r.p05)) + " a " + espesorTxt(aMm(r.p95)) + "</td><td class='num'>" + Math.round(prob * 100) + " %</td>";
      }
      h += "<td><button type='button' class='boton suave mini' data-quitar='" + i + "' aria-label='Quitar sitio'>×</button></td></tr>";
    });
    h += "</tbody></table></div>";
    if (MC && SEL >= 0 && MC.sitios[SEL]) h += "<div class='grafico-cont' id='g-hist'></div>";
    cont.innerHTML = h;
    if (MC && SEL >= 0 && MC.sitios[SEL]) GR.histograma($("g-hist"), MC.sitios[SEL].cargas.map(aMm), umb, "mm", "Espesor en " + S.sitios[SEL].nombre);
    $("s-nota-tabla").textContent = MC ? "Rango del 90 %: entre el percentil 5 y el 95 de " + MC.sitios[0].cargas.length + " corridas. Toca una fila para ver la distribución." :
      "Espesor con la densidad del depósito del escenario (" + S.rhoDep + " kg/m³). Calcula la incertidumbre para ver el rango.";
  }
  $("s-tabla").addEventListener("change", function (ev) {
    var t = ev.target, i = t.dataset.i;
    if (i === undefined) return;
    if (t.dataset.c === "nombre") S.sitios[+i].nombre = t.value.slice(0, 80);
    else { var v = N.numero(t.value); if (Number.isFinite(v) && v >= 0 && v <= 6500) { S.sitios[+i].z = v; MC = null; } else nota("Cota inválida. Se conserva la anterior."); }
    S.puesto.sitio = 1;
    pintarSitios(); tablaSitios(); guardar();
  });
  $("s-tabla").addEventListener("click", function (ev) {
    var q = ev.target.dataset.quitar;
    if (q !== undefined) { S.sitios.splice(+q, 1); S.puesto.sitio = 1; S.sel = Math.max(0, Math.min(S.sel - (S.sel > +q ? 1 : 0), S.sitios.length - 1)); MC = null; SEL = -1; pintarSitios(); tablaSitios(); guardar(); return; }
    var tr = ev.target.closest("tr[data-fila]");
    if (tr && ev.target.tagName !== "INPUT" && MC) { SEL = +tr.dataset.fila; tablaSitios(); }
  });
  $("s-poblados").addEventListener("click", function () { delete S.puesto.sitio; poblados(); });
  $("s-vaciar").addEventListener("click", function () { S.sitios = []; S.sel = 0; S.puesto.sitio = 1; MC = null; pintarSitios(); tablaSitios(); guardar(); });
  $("s-pegar-b").addEventListener("click", function () {
    var r = LE.sitios($("s-pegar").value);
    if (r.sitios.length) { S.puesto.sitio = 1; S.sel = S.sitios.length; }
    r.sitios.forEach(function (x) { S.sitios.push({ nombre: x.nombre, lat: x.lat, lon: x.lon, z: x.z === null ? S.zp : x.z }); });
    MC = null; pintarSitios(); tablaSitios(); guardar();
    nota(r.sitios.length + " sitios agregados" + LE.avisoMalas(r.malas) + (r.malas.length ? ". Revisa las coordenadas, la cota y los separadores." : "."));
  });
  $("s-buscar-b").addEventListener("click", buscarLugar);
  $("s-buscar").addEventListener("keydown", function (e) { if (e.key === "Enter") buscarLugar(); });
  function buscarLugar() {
    var q = $("s-buscar").value.trim();
    if (!q) return;
    $("s-resultados").innerHTML = "<p class='nota'>Buscando…</p>";
    fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=ec&accept-language=es&q=" + encodeURIComponent(q))
      .then(function (r) { return r.json(); }).then(function (lista) {
        if (!Array.isArray(lista) || !lista.length) { $("s-resultados").innerHTML = "<p class='nota'>No se encontró ese lugar en Ecuador.</p>"; return; }
        $("s-resultados").innerHTML = lista.map(function (x, i) {
          return "<button type='button' class='boton suave mini resultado' data-k='" + i + "'>Agregar: " + esc(x.display_name) + "</button>";
        }).join("");
        $("s-resultados").querySelectorAll("button").forEach(function (b) {
          b.addEventListener("click", function () {
            var x = lista[+b.dataset.k]; S.puesto.sitio = 1;
            S.sitios.push({ nombre: String(x.name || x.display_name.split(",")[0]).slice(0, 80), lat: +(+x.lat).toFixed(4), lon: +(+x.lon).toFixed(4), z: S.zp });
            MC = null; pintarSitios(); tablaSitios(); guardar(); $("s-resultados").innerHTML = "";
          });
        });
      }).catch(function () { $("s-resultados").innerHTML = "<p class='nota'>La búsqueda no respondió. Puedes agregar el sitio tocando el mapa.</p>"; });
  }
  $("s-cotas").addEventListener("click", function () {
    if (!S.sitios.length) return;
    var lotes = [], todo = S.sitios.slice();
    for (var i = 0; i < todo.length; i += 100) lotes.push(todo.slice(i, i + 100));
    $("s-cotas-nota").textContent = "Consultando cotas…";
    var k = 0;
    Promise.all(lotes.map(function (lt) {
      return fetch("https://api.open-meteo.com/v1/elevation?latitude=" + lt.map(function (s) { return s.lat.toFixed(4); }).join(",") +
        "&longitude=" + lt.map(function (s) { return s.lon.toFixed(4); }).join(",")).then(function (r) { return r.json(); });
    })).then(function (res) {
      if (todo.length !== S.sitios.length || todo.some(function (s, i) { return s !== S.sitios[i]; })) return;
      if (res.some(function (r, i) { return !Array.isArray(r.elevation) || r.elevation.length !== lotes[i].length || !r.elevation.every(Number.isFinite); })) throw new Error("Cotas incompletas");
      res.forEach(function (r) { r.elevation.forEach(function (z) { todo[k++].z = Math.round(z); }); });
      S.puesto.sitio = 1;
      $("s-cotas-nota").innerHTML = "Cotas del modelo de elevación Copernicus GLO-90 (ESA) a través de <a href='https://open-meteo.com/' rel='noopener'>Open-Meteo</a> (CC BY 4.0).";
      MC = null; pintarSitios(); tablaSitios(); guardar();
    }).catch(function () { $("s-cotas-nota").textContent = "No se pudieron traer las cotas. Puedes escribirlas en la tabla."; });
  });

  // ---------------------------------------------------------------- umbrales de impacto
  $("s-umbrales").innerHTML =
    "<table class='tabla'><thead><tr><th>Espesor</th><th>Qué suele pasar</th></tr></thead><tbody>" +
    "<tr><td>Menos de 1 mm</td><td>Puede dañar cultivos y pastos por acidez o por bloquear la luz.</td></tr>" +
    "<tr><td>Menos de 10 mm</td><td>Puede afectar la salud de personas vulnerables y alterar infraestructura, aviación y agricultura; la mayoría de las actividades económicas se ven afectadas.</td></tr>" +
    "<tr><td>Alrededor de 100 mm</td><td>Pueden colapsar techos livianos de gran luz y poca pendiente no diseñados por ingenieros; por debajo, el daño estructural es poco probable. Más de 100 mm suele obligar a rehabilitar el suelo.</td></tr>" +
    "</tbody></table><p class='nota'>Resumen de Wilson, Jenkins y Stewart (2015). Bonadonna et al. (2005) usaron 10 kg/m² (daño a la agricultura), 150 kg/m² (carga mínima de colapso de techos) y 700 kg/m² (colapso de todos los techos), de observaciones en Nueva Zelanda. La ceniza mojada pesa más que la seca para el mismo espesor.</p>";

  // ---------------------------------------------------------------- incertidumbre
  function rangos() {
    var u = S.unc, p = params();
    return {
      H: [Math.max(Math.min(S.H, S.zv + 300), S.H - u.H), S.H + u.H],
      M: [p.M / Math.max(1, u.M), p.M * Math.max(1, u.M)],
      phiMed: [S.phiMed - u.med, S.phiMed + u.med],
      phiSig: [Math.max(0.3, S.phiSig - u.sig), S.phiSig + u.sig],
      K: [S.K / Math.max(1, u.K), S.K * Math.max(1, u.K)],
      vFactor: [Math.max(0.05, 1 - u.v / 100), 1 + u.v / 100],
      dDir: [-u.dir, u.dir]
    };
  }
  function barra(id, f) { var b = $(id); b.classList.remove("oculto"); b.firstElementChild.style.width = Math.round(f * 100) + "%"; if (f >= 1) setTimeout(function () { b.classList.add("oculto"); }, 400); }
  $("u-correr").addEventListener("click", function () {
    if (!S.sitios.length) { nota("Agrega al menos un sitio."); return; }
    if (UNC.some(function (c) { return !validarCampo(c[0], num(c[0])); })) { nota("Revisa los intervalos de incertidumbre."); return; }
    var revision = revisionMC, sitios = JSON.stringify(S.sitios);
    barra("u-progreso", 0);
    var b = $("u-correr"); b.disabled = true;
    calcular({ tipo: "mcSitios", p: params(), perfil: perfil(), rangos: rangos(), sitios: sitiosLocales(), n: S.unc.n, semilla: 20061 }, function (r) {
      b.disabled = false; barra("u-progreso", 1);
      if (revision !== revisionMC || sitios !== JSON.stringify(S.sitios)) { Marco.refrescar(); return; }
      MC = r; SEL = 0; tablaSitios(); Marco.refrescar();
    }, function (e) { b.disabled = false; barra("u-progreso", 1); nota("No se pudo calcular: " + e); Marco.refrescar(); }, function (m) { if (m.avance !== undefined) barra("u-progreso", m.avance); });
  });
  $("u-mapa").addEventListener("click", function () {
    if (!MALLA) return;
    if (UNC.some(function (c) { return !validarCampo(c[0], num(c[0])); })) { nota("Revisa los intervalos de incertidumbre."); return; }
    var revision = revisionMC;
    barra("u-progreso", 0);
    var b = $("u-mapa"); b.disabled = true;
    var n = Math.min(S.unc.n, 300), res = 61;
    calcular({ tipo: "mcMalla", p: Object.assign(params(), { nCol: Math.min(S.pasos, 30), nPart: Math.min(S.pasos, 30) }), perfil: perfil(), rangos: rangos(),
      lim: MALLA.lim, nx: res, ny: res, zp: S.zp, umbral: S.unc.umbral * S.rhoDep / 1000, n: n, semilla: 777 }, function (r) {
      b.disabled = false; barra("u-progreso", 1); if (revision !== revisionMC) return;
      PROB = r; S.capa = "prob"; $("m-capa").value = "prob"; pintarCapa(); abrir("escenario");
      nota("Mapa de probabilidad con " + n + " corridas y 30 pasos por eje, en una malla de " + res + " × " + res + ".");
    }, function (e) { b.disabled = false; barra("u-progreso", 1); nota("No se pudo calcular: " + e); }, function (m) { if (m.avance !== undefined) barra("u-progreso", m.avance); });
  });

  // ---------------------------------------------------------------- ajuste
  var DATOS = null, AJ = null;
  function llenarAjuste() {
    $("d-coord").value = S.ajuste.coord; $("d-medida").value = S.ajuste.medida; $("d-z").value = S.ajuste.z;
    $("d-datos").value = S.ajuste.texto; $("d-criterio").value = S.ajuste.criterio;
    $("d-libres").innerHTML = Object.keys(MO.AJUSTABLES).map(function (k) {
      return "<button type='button' data-k='" + k + "' class='" + (S.ajuste.libres.indexOf(k) >= 0 ? "activa" : "") + "' aria-pressed='" + (S.ajuste.libres.indexOf(k) >= 0) + "'>" + esc(MO.AJUSTABLES[k].nombre) + "</button>";
    }).join("");
  }
  $("d-libres").addEventListener("click", function (ev) {
    var k = ev.target.dataset.k;
    if (!k) return;
    var i = S.ajuste.libres.indexOf(k);
    if (i >= 0) S.ajuste.libres.splice(i, 1); else S.ajuste.libres.push(k);
    llenarAjuste(); actualizarDatos(); guardar();
  });
  ["d-coord", "d-medida", "d-criterio"].forEach(function (id) {
    $(id).addEventListener("change", function () {
      S.ajuste.coord = $("d-coord").value; S.ajuste.medida = $("d-medida").value; S.ajuste.criterio = $("d-criterio").value; actualizarDatos(); guardar();
    });
  });
  $("d-z").addEventListener("input", function () {
    var v = num("d-z");
    if (!validarCampo("d-z", v)) { nota("Revisa la cota. Se mantiene el último valor válido."); return; }
    S.ajuste.z = v; actualizarDatos(); guardar();
  });
  function cambiarTexto(t) {
    var a = S.ajuste;
    if (t.length > 200000) { nota("La lista supera 200000 caracteres. Se conserva la lista anterior."); return false; }
    // Una edición parcial o quitar la cabecera no convierte las filas simuladas en medidas.
    var sim = /^# Datos sintéticos/m.test(t);
    if (!sim && a.sintetico) {
      var anteriores = new Set(a.texto.split("\n").filter(function (l) { return l.trim() && l[0] !== "#"; }));
      sim = t.split("\n").some(function (l) { return anteriores.has(l); });
    }
    a.texto = t; a.sintetico = sim;
    actualizarDatos(); guardar(); return true;
  }
  $("d-datos").addEventListener("input", function () { if (!cambiarTexto(this.value)) this.value = S.ajuste.texto; });

  /* Lee los datos pegados. Devuelve puntos en metros respecto del centro de emisión, con la carga en kg/m². */
  function leerDatos() {
    var incorporadas = [];
    var UTM = window.UTM, P = proyeccion(), out = [], leido = LE.medidas(S.ajuste.texto), malas = leido.malas, zona = UTM.zona(S.lon), extendido = 0, otro = 0;
    leido.medidas.forEach(function (d) {
      var lat = d.a, lon = d.b;
      if (S.ajuste.coord === "utm") {
        if (d.a < 100000 || d.a > 900000 || d.b < 0 || d.b > 10200000) { malas.push(d.linea); return; }
        var sur = d.b > 5e6, g = UTM.aGeo(d.a, d.b, zona, sur);
        // La regla ecuatoriana falla a latitudes altas. Solo se cambia si la otra
        // interpretación UTM cae en el dominio local y la primera queda fuera.
        if (d.b <= 1e7 && Math.abs(P.aKm(g[1], g[0])[1]) > 750) {
          var alt = UTM.aGeo(d.a, d.b, zona, !sur), xy = P.aKm(alt[1], alt[0]);
          if (alt[0] >= -80 && alt[0] <= 84 && Math.abs(xy[0]) <= 750 && Math.abs(xy[1]) <= 750) {
            g = alt; otro++;
          }
        }
        lat = g[0]; lon = g[1];
      }
      if (!LE.enElMapa(lat, lon)) { malas.push(d.linea); return; }
      var q = P.aKm(lon, lat), carga;
      if (S.ajuste.medida === "cm") carga = d.medida / 100 * S.rhoDep;
      else if (S.ajuste.medida === "mm") carga = d.medida / 1000 * S.rhoDep;
      else carga = d.medida;
      if (!Number.isFinite(carga) || !(carga > 0)) { malas.push(d.linea); return; }
      // Algunas tablas ecuatorianas mantienen el falso norte de la zona sur al cruzar el ecuador.
      if (S.ajuste.coord === "utm" && d.b > 10000000) extendido++;
      if (d.comaAntesOmitida) incorporadas.push(d.linea);
      out.push({ n: q[1] * 1000, e: q[0] * 1000, z: d.z === null ? S.ajuste.z : d.z, obs: carga, lat: lat, lon: lon, medida: d.medida, nombre: "Línea " + d.linea });
    });
    malas.sort(function (x, y) { return x - y; });
    return { puntos: out, malas: malas, extendido: extendido, otro: otro, incorporadas: incorporadas };
  }
  function actualizarDatos() {
    ++revisionAjuste; AJ = null;
    $("d-resultado").innerHTML = "<p class='nota'>Aún no hay ajuste.</p>";
    $("g-ajuste").textContent = "";
    if (!S.ajuste.texto.trim()) { DATOS = null; $("d-estado").textContent = ""; pintarDatos(); return; }
    if (/^# Datos sintéticos/m.test(S.ajuste.texto)) S.ajuste.sintetico = true;
    var r = leerDatos(); DATOS = r.puntos;
    var puntos = new Set(), repetidos = 0;
    DATOS.forEach(function (p) {
      var k = [p.lat, p.lon, p.z, p.medida].join("|");
      if (puntos.has(k)) repetidos++; else puntos.add(k);
    });
    var nuevas = r.incorporadas, aviso = "";
    if (nuevas.length) {
      aviso = " Ahora se incluye" + (nuevas.length === 1 ? " la línea " : "n las líneas ") + nuevas.slice(0, 5).join(", ") +
        (nuevas.length > 5 ? " y " + (nuevas.length - 5) + " más" : "") +
        ". La versión anterior no reconocía esas comas decimales. Comprueba el recuento antes de repetir el ajuste.";
    }
    $("d-estado").textContent = (S.ajuste.sintetico ? "Datos sintéticos. " : "") + r.puntos.length + (r.puntos.length === 1 ? " punto leído" : " puntos leídos") + LE.avisoMalas(r.malas) + "." + aviso +
      (r.malas.length ? " Revisa las coordenadas, los separadores, la cota y que la medida sea positiva." : "") +
      (r.extendido ? " Se interpretaron " + r.extendido + " valores mayores de 10 000 000 m con el falso norte de la zona sur prolongado al norte del ecuador. Comprueba que tu tabla usa esa convención." : "") +
      (r.otro ? " En " + r.otro + (r.otro === 1 ? " fila UTM" : " filas UTM") + " se usó el hemisferio " + (S.lat > 0 ? "norte" : "sur") + " por cercanía al volcán. Comprueba las coordenadas." : "") +
      (repetidos ? " Hay filas repetidas (" + repetidos + "). Se incluyen en el ajuste con su propio peso." : "") +
      (DATOS.some(function (p) { return dist(p) > 300; }) ? " Hay puntos a más de 300 km. Revisa las coordenadas y los límites de la proyección local." : "") +
      (r.puntos.length ? " Distancias al centro de emisión: de " + Math.min.apply(null, r.puntos.map(dist)).toFixed(1) + " a " + Math.max.apply(null, r.puntos.map(dist)).toFixed(1) + " km." : "");
    pintarDatos();
    function dist(q) { return Math.hypot(q.n, q.e) / 1000; }
  }
  $("d-leer").addEventListener("click", actualizarDatos);
  var capaDatos = null;
  function pintarDatos() {
    if (!mapa) return;
    if (capaDatos) mapa.removeLayer(capaDatos);
    capaDatos = L.layerGroup().addTo(mapa);
    (DATOS || []).forEach(function (q) {
      L.circleMarker([q.lat, lonMapa(q.lon)], { radius: 3, color: "#2f6db5", weight: 1, fillOpacity: 0.8 })
        .bindTooltip(q.nombre + ": " + q.medida + " " + ({ cm: "cm", mm: "mm", kgm2: "kg/m²" })[S.ajuste.medida]).addTo(capaDatos);
    });
  }
  $("d-ejemplo").addEventListener("click", function () {
    // Puntos sintéticos del escenario actual con ruido del 20 %, para probar el ajuste.
    var Tab = T.preparar(params(), perfil()), P = proyeccion(), rnd = MO.azar(42), lineas = [];
    var lim = MALLA ? MALLA.lim : { nMin: -3e4, nMax: 3e4, eMin: -3e4, eMax: 3e4 };
    for (var k = 0; k < 400 && lineas.length < 40; k++) {
      var n = lim.nMin + rnd() * (lim.nMax - lim.nMin), e = lim.eMin + rnd() * (lim.eMax - lim.eMin);
      var c = T.carga(Tab, n, e, S.zp);
      var mm = aMm(c) * (1 + 0.2 * (2 * rnd() - 1));
      if (mm < 0.3) continue;
      var g = P.aGeo(e / 1000, n / 1000);
      lineas.push(g[1].toFixed(4) + ", " + G.longitud(g[0]).toFixed(4) + ", " + (+mm.toPrecision(3)));
    }
    S.ajuste.z = S.zp; S.ajuste.sintetico = true; S.ajuste.coord = "geo"; S.ajuste.medida = "mm"; S.ajuste.texto = "# Datos sintéticos del escenario actual con ±20 % de ruido\n" + lineas.join("\n");
    llenarAjuste(); guardar(); $("d-leer").click();
  });
  $("d-ajustar").addEventListener("click", function () {
    actualizarDatos();
    var revision = revisionAjuste;
    if (!DATOS) { nota("Faltan las medidas."); return; }
    if (DATOS.length < 3) { nota("Hacen falta al menos 3 puntos."); return; }
    if (!S.ajuste.libres.length) { nota("Elige al menos un parámetro para ajustar."); return; }
    if (S.ajuste.libres.length >= DATOS.length) { nota("Hay más parámetros libres que puntos."); return; }
    var b = $("d-ajustar"); b.disabled = true; barra("d-progreso", 0.05);
    var p = Object.assign(params(), { nCol: Math.min(S.pasos, 40), nPart: Math.min(S.pasos, 40) });
    var antes = { p: p };
    calcular({ tipo: "ajuste", p: p, perfil: perfil(), puntos: DATOS.map(function (q) { return { n: q.n, e: q.e, z: q.z, obs: q.obs }; }),
      libres: S.ajuste.libres.slice(), criterio: S.ajuste.criterio, reinicios: 3, maxIt: 400 }, function (res) {
      b.disabled = false; barra("d-progreso", 1);
      if (revision !== revisionAjuste) { Marco.refrescar(); return; }
      AJ = res; AJ.antes = antes; mostrarAjuste(); Marco.refrescar();
      if (S.ajuste.libres.indexOf("M") >= 0) pedirMargen(revision);
    }, function (e) { b.disabled = false; barra("d-progreso", 1); nota("No se pudo ajustar: " + e); Marco.refrescar(); },
    function (m) { if (m.evaluaciones) barra("d-progreso", Math.min(0.95, m.evaluaciones / 3600)); });
  });
  // La masa ajustada sola engaña: se busca qué otras masas calzan casi igual. Tarda de segundos a cerca de un minuto,
  // así que va en un trabajador aparte para no detener el mapa.
  var aparte = null;
  function pedirMargen(revision) {
    var de = AJ, este = null;
    if (aparte) { aparte.terminate(); aparte = null; }
    function listo(g) {
      if (este) { este.terminate(); if (aparte === este) aparte = null; }
      if (revision !== revisionAjuste || AJ !== de) return;
      AJ.margen = g; pintarMargen(); Marco.refrescar();
    }
    try { este = aparte = new Worker(RUTA_TRABAJADOR); } catch (e) { listo(null); return; }
    este.onmessage = function (ev) { if (ev.data.error) listo(null); else if (ev.data.resultado) listo(ev.data.resultado); };
    este.onerror = function () { listo(null); };
    este.postMessage({ id: 1, tipo: "margen", p: de.p, perfil: de.perfil, puntos: DATOS.map(function (q) { return { n: q.n, e: q.e, z: q.z, obs: q.obs }; }), criterio: S.ajuste.criterio,
      errorAltura: S.ajuste.libres.indexOf("H") >= 0 ? 0.5 : 0.2 }); // ±20 % es lo que suele errar una altura observada (Costa et al., 2016)
  }
  function km1(m) { return String(+(m / 1000).toFixed(1)); }
  function margenTxt() {
    var g = AJ && AJ.margen;
    if (!g) return null;
    var veces = g.hi / g.lo, sinFin = g.abiertoLo || g.abiertoHi;
    var rango = g.abiertoHi ? (g.abiertoLo ? "cualquiera" : "desde " + cient(g.lo) + " kg, sin tope") : g.abiertoLo ? "hasta " + cient(g.hi) + " kg, sin piso" : "de " + cient(g.lo) + " a " + cient(g.hi) + " kg";
    return { rango: rango, clase: sinFin || veces > 30 ? "malo" : veces > 5 ? "regular" : "bueno",
      juicio: sinFin || veces > 30 ? "Estos sitios no fijan la masa. Hacen falta medidas más lejos del volcán y a los dos lados del eje de la nube." : veces > 5 ? "La masa es solo un orden de magnitud." : "Los sitios fijan bien la masa.",
      altura: g.altura ? "Cuenta con la columna entre " + km1(g.altura[0]) + " y " + km1(g.altura[1]) + " km sobre el mar." : "",
      paraguas: MO.cabeParaguas((AJ.p.H - AJ.p.zv) / 1000) ? "Una columna de " + km1(AJ.p.H - AJ.p.zv) + " km sobre el cráter pudo abrir una nube paraguas. Este modelo no la tiene, y entonces la masa puede salir mal aunque calce." : "" };
  }
  function pintarMargen() {
    var d = $("d-margen"); if (!d || !AJ) return;
    var t = margenTxt();
    d.innerHTML = t ? "<p class='" + (t.clase === "bueno" ? "nota" : "aviso") + "'><b>Masas que calzan casi igual: " + t.rango + ".</b> " + t.juicio + (t.altura ? " " + t.altura : "") + "</p>" + (t.paraguas ? "<p class='aviso'>" + t.paraguas + "</p>" : "") : AJ.margen === null ? "<p class='nota'>No se pudo calcular el margen de la masa.</p>" : "<p class='nota'>Buscando qué otras masas calzan casi igual. Con muchos sitios tarda cerca de un minuto.</p>";
  }
  function valorTxt(k, v) {
    if (k === "M") return cient(v) + " kg";
    if (k === "H") return Math.round(v) + " m";
    if (k === "K") return (+v.toPrecision(3)) + " m²/s";
    if (k === "FTT") return Math.round(v) + " s";
    if (k === "phiMed" || k === "phiSig") return v.toFixed(2) + " φ";
    if (k === "vFactor") return "× " + v.toFixed(2);
    if (k === "dDir") return (v >= 0 ? "+" : "") + v.toFixed(0) + "°";
    return (+v.toPrecision(3)).toString();
  }
  function mostrarAjuste() {
    var m = AJ.medidas, h = "<table class='tabla'><thead><tr><th>Parámetro</th><th class='num'>Escenario</th><th class='num'>Ajustado</th></tr></thead><tbody>";
    S.ajuste.libres.forEach(function (k) {
      var antes = k === "vFactor" ? 1 : k === "dDir" ? 0 : AJ.antes.p[k], despues = k === "vFactor" ? AJ.vFactor : k === "dDir" ? AJ.dDir : AJ.p[k];
      var cerca = AJUSTE_LIMITE(k, despues);
      h += "<tr><td>" + esc(MO.AJUSTABLES[k].nombre) + "</td><td class='num'>" + valorTxt(k, antes) + "</td><td class='num'><b>" + valorTxt(k, despues) + "</b>" + (cerca ? " <span class='aviso-chico'>en el límite</span>" : "") + "</td></tr>";
    });
    h += "</tbody></table>" + (S.ajuste.libres.indexOf("M") >= 0 ? "<div id='d-margen' aria-live='polite'></div>" : "") + "<div class='cifras'>" +
      "<div class='cifra destacada'><span>Error típico (en log)</span><b>× " + Math.pow(10, m.rmsLog).toFixed(2) + "</b></div>" +
      "<div class='cifra'><span>R² (carga)</span><b>" + (m.r2 === null ? "No definido" : m.r2.toFixed(2)) + "</b></div>" +
      "<div class='cifra'><span>Chi² de Tephra2</span><b>" + (+m.chi2.toPrecision(3)) + "</b></div>" +
      "<div class='cifra'><span>Error cuadrático medio</span><b>" + (+m.rmse.toPrecision(3)) + "</b> <small>kg/m²</small></div></div>" +
      "<p class='nota'>«Error típico × 1.3» quiere decir que el modelo suele quedar dentro de un 30 % de lo medido. " + AJ.evaluaciones + " evaluaciones del modelo, desde varios comienzos (Nelder-Mead). Un parámetro que queda en el límite de su rango no está determinado por los datos.</p>" +
      "<div class='acciones'><button class='boton' id='d-usar' type='button'>Usar estos valores en el escenario</button></div>";
    $("d-resultado").innerHTML = h; pintarMargen();
    var f = S.ajuste.medida === "cm" ? 100 / S.rhoDep : S.ajuste.medida === "mm" ? 1000 / S.rhoDep : 1;
    var u = { cm: "cm", mm: "mm", kgm2: "kg/m²" }[S.ajuste.medida];
    GR.ajuste($("g-ajuste"), DATOS.map(function (q) { return q.obs * f; }), AJ.calc.map(function (c) { return c * f; }), DATOS.map(function (q) { return q.nombre; }), u);
    $("d-usar").addEventListener("click", function () { usarAjuste(); abrir("escenario"); nota("El escenario usa ahora los valores ajustados."); });
  }
  function usarAjuste() {
      if (!AJ) return;
      var libres = S.ajuste.libres;
      ["M", "H", "phiMed", "phiSig", "K", "FTT", "alfa", "beta"].forEach(function (k) {
        if (libres.indexOf(k) < 0) return;
        S[k] = AJ.p[k];
        S.puesto[({ M: "masa", H: "H", phiMed: "grano", phiSig: "grano" })[k] || "parametros"] = 1;
      });
      // El ajuste varía H con la masa fija si M no es libre. Mastin la cambiaría de nuevo.
      if (libres.includes("M") || (libres.includes("H") && S.modo === "mastin")) {
        S.M = AJ.p.M; S.modo = "masa"; S.puesto.masa = 1;
      }
      if (S.ajuste.libres.indexOf("vFactor") >= 0 || S.ajuste.libres.indexOf("dDir") >= 0) {
        S.viento = S.viento.map(function (w) { return { z: w.z, v: w.v * AJ.vFactor, dir: ((w.dir + AJ.dDir) % 360 + 360) % 360 }; });
        S.vientoFuente = ""; S.puesto.viento = 1;
      }
      S.ejemplo = ""; S.ajustado = true; llenar(); recalcular(true);
  }
  function AJUSTE_LIMITE(k, v) {
    if (k === "dDir") return false; // el rumbo da la vuelta: no tiene límites
    var a = MO.AJUSTABLES[k], lo = a.min === null ? S.zv + 500 : a.min, hi = a.max;
    if (a.log) return Math.abs(Math.log(v / lo)) < 0.02 * Math.log(hi / lo) || Math.abs(Math.log(hi / v)) < 0.02 * Math.log(hi / lo);
    return (v - lo) < 0.02 * (hi - lo) || (hi - v) < 0.02 * (hi - lo);
  }


  // ---------------------------------------------------------------- exportar
  $("i-enlace").addEventListener("click", function () {
    var s = JSON.parse(JSON.stringify(S)); s.ajuste.texto = ""; delete s.ajuste.sintetico;
    var url = location.origin + location.pathname + "#e=" + btoa(unescape(encodeURIComponent(JSON.stringify(s))));
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { nota("Enlace copiado."); }, function () {
      window.prompt("Copia el enlace:", url);
    });
  });
  $("i-borrar").addEventListener("click", function () {
    S = inicial(); DATOS = AJ = null; $("d-resultado").innerHTML = "<p class='nota'>Aún no hay ajuste.</p>"; $("g-ajuste").innerHTML = $("d-estado").textContent = ""; pintarDatos();
    llenar(); poblados(); recalcular(true); try { almacen().removeItem(clave()); } catch (e) { /* nada */ } Marco.borrar(); nota("Datos borrados.");
  });

  // ---------------------------------------------------------------- lo que usan las fichas y el informe
  window.Ceniza = {
    almacen: almacen, clave: clave,
    estado: function () { return S; }, abrirPanel: abrir, volcanes: function () { return VOLCANES; }, EJEMPLOS: EJEMPLOS, params: params, perfil: perfil, malla: function () { return MALLA; }, calculando: function () { return calculando || !MALLA; }, masa: masaEfectiva, mm: aMm, espesorTxt: espesorTxt, cargaTxt: cargaTxt, cient: cient, diametroTxt: diametroTxt, duracionTxt: duracionTxt, rumboTxt: rumboTxt,
    area: areaSobre, alcance: alcance, cargas: cargasSitios, proyeccion: proyeccion, distancia: function (s) { return G.rumboDistancia(S.lon, S.lat, s.lon, s.lat); }, mc: function () { return MC; }, corriendo: function () { return $("u-correr").disabled; }, incertidumbre: function () { $("u-correr").click(); Marco.refrescar(); },
    avisos: function () { return Array.from($("r-avisos").querySelectorAll(".aviso")).map(function (p) { return p.textContent; }); },
    // Cambia el escenario, anota qué puso la persona y vuelve a calcular.
    cambiar: function (que, hacer) {
      var antes = Object.assign({}, S);
      hacer(S);
      if (S.H <= S.zv + 200) { S = antes; Marco.aviso("La columna debe superar el cráter en más de 200 m."); return; }
      S.puesto[que] = 1; S.ejemplo = "";
      if (que === "viento" || que === "volcan") S.vientoFuente = "";
      if (que === "volcan" && !S.puesto.sitio) poblados();
      llenar(); recalcular();
    },
    elegirVolcan: function (n) { $("v-volcan").value = n; $("v-volcan").dispatchEvent(new Event("change")); }, traerViento: function () { var d = new Date(); d.setUTCMinutes(0, 0, 0); $("w-fecha").value = d.toISOString().slice(0, 13) + ":00"; $("w-traer").click(); },
    sitio: function (s) { if (typeof s === "number") S.sel = s; else { S.sitios.push({ nombre: s.nombre, lat: s.lat, lon: s.lon, z: Number.isFinite(s.z) ? s.z : S.zp }); S.sel = S.sitios.length - 1; MC = null; } S.puesto.sitio = 1; pintarSitios(); tablaSitios(); guardar(); },
    datos: function () { return DATOS; }, medidas: function (t) { cambiarTexto(t); llenarAjuste(); }, leido: function () { return $("d-estado").textContent; },
    opcion: function (k, v) { S.ajuste[k] = v; llenarAjuste(); actualizarDatos(); guardar(); }, ajustar: function () { if (!DATOS || DATOS.length < 3) return "Hacen falta al menos 3 puntos."; if (S.ajuste.libres.length >= DATOS.length) S.ajuste.libres = S.ajuste.libres.slice(0, DATOS.length - 1); $("d-ajustar").click(); Marco.refrescar(); }, ajustando: function () { return $("d-ajustar").disabled; }, ajuste: function () { return AJ; }, margen: margenTxt, usarAjuste: usarAjuste,
    extension: function (v) { S.ext = +v; $("m-ext").value = v; recalcular(); }, abrirCaso: aplicarEjemplo, ejemplo: function () { aplicarEjemplo("tungurahua2006"); }
  };
  $("i-csv").addEventListener("click", function () {
    if (!MALLA) return;
    var m = MALLA.malla, P = proyeccion(), filas = ["longitud,latitud,carga_kg_m2,espesor_mm"];
    for (var j = 0; j < m.ny; j++) for (var i = 0; i < m.nx; i++) {
      var g = P.aGeo((m.lim.eMin + i * m.de) / 1000, (m.lim.nMax - j * m.dn) / 1000), v = m.v[j * m.nx + i];
      filas.push(G.longitud(g[0]).toFixed(5) + "," + g[1].toFixed(5) + "," + v.toPrecision(5) + "," + aMm(v).toPrecision(5));
    }
    descargar("malla-ceniza.csv", filas.join("\n") + "\n", "text/csv");
  });
  $("i-sitios").addEventListener("click", function () {
    if (!MALLA) { nota("Espera a que termine el cálculo."); return; }
    if (!S.sitios.length) { nota("No hay sitios."); return; }
    var v = cargasSitios() || [], filas = ["sitio,latitud,longitud,cota_m,distancia_km,carga_kg_m2,espesor_mm" + (MC ? ",espesor_p05_mm,espesor_p50_mm,espesor_p95_mm,prob_superar_" + S.unc.umbral + "mm" : "")];
    S.sitios.forEach(function (s, i) {
      var rd = G.rumboDistancia(S.lon, S.lat, s.lon, s.lat);
      var nombre = String(s.nombre);
      if (/^[\s\uFEFF]*[=+@\-＝＋＠－]/.test(nombre)) nombre = "'" + nombre;
      var f = ['"' + nombre.replace(/"/g, '""') + '"', s.lat, s.lon, s.z, rd.d.toFixed(2), (v[i]).toPrecision(5), aMm(v[i]).toPrecision(5)];
      if (MC) { var r = MC.sitios[i]; f.push(aMm(r.p05).toPrecision(4), aMm(r.p50).toPrecision(4), aMm(r.p95).toPrecision(4), (r.cargas.filter(function (c) { return aMm(c) >= S.unc.umbral; }).length / r.cargas.length).toFixed(3)); }
      filas.push(f.join(","));
    });
    descargar("sitios-ceniza.csv", filas.join("\n") + "\n", "text/csv");
  });
  $("i-geojson").addEventListener("click", function () {
    if (!ISO) return;
    var c = capaActual(), fs = [];
    if (!c) return;
    ISO.lineas.forEach(function (iso) {
      iso.lineas.forEach(function (ll) {
        if (ll.length < 2) return;
        var pr = S.capa === "prob" ? { probabilidad: iso.nivel } : S.capa === "carga" ? { carga_kg_m2: iso.nivel, espesor_mm: aMm(iso.nivel) } : { espesor_mm: iso.nivel, carga_kg_m2: iso.nivel * S.rhoDep / 1000 };
        G.tramosGeoJSON(ll).forEach(function (tramo) {
          var coords = tramo.map(function (q) { return [+q[0].toFixed(5), +q[1].toFixed(5)]; });
          fs.push({ type: "Feature", properties: pr, geometry: { type: "LineString", coordinates: coords } });
        });
      });
    });
    descargar("isopacas.geojson", JSON.stringify({ type: "FeatureCollection", properties: { capa: c.titulo }, features: fs }), "application/geo+json");
  });
  function datosFigura() {
    var c = capaActual();
    return { capa: c, iso: ISO, malla: c && c.m, S: S, sitios: cargasSitios(), proy: proyeccion(), masa: masaEfectiva(), espesorTxt: espesorTxt, cient: cient };
  }
  $("i-svg").addEventListener("click", function () {
    if (!MALLA) return;
    descargar("ceniza-" + (S.volcan || "escenario").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".svg", window.FIGURA.svg(datosFigura()), "image/svg+xml");
  });
  $("i-png").addEventListener("click", function () {
    if (!MALLA) return;
    window.FIGURA.png(datosFigura(), function (blob) {
      descargar("ceniza-" + (S.volcan || "escenario").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png", blob);
    });
  });

  // ---------------------------------------------------------------- inicio
  var origen = cargarEstado(); marcarEntrada();
  if (sesion) $("persistencia").textContent = "Escenario del enlace. Los cambios se guardan solo en esta pestaña. El enlace incluye sitios y opciones del ajuste, sin medidas ni notas.";
  Promise.all([
    fetch("data/volcanes.json").then(function (r) { return r.json(); }).catch(function () { return { volcanes: [] }; }),
    fetch("data/poblados.json").then(function (r) { return r.json(); }).catch(function () { return { poblados: [] }; })
  ]).then(function (d) {
    VOLCANES = d[0].volcanes.sort(function (a, b) { return a.nombre.localeCompare(b.nombre, "es"); });
    POBLADOS = d[1].poblados;
    $("v-volcan").innerHTML = "<option value=''>Otro (coordenadas propias)</option>" + VOLCANES.map(function (v) {
      return "<option value='" + esc(v.nombre) + "'>" + esc(v.nombre) + " (" + v.cota + " m)</option>";
    }).join("");
    if (!origen) { llenar(); poblados(); recalcular(true); }
    else { llenar(); recalcular(true); if (origen === "enlace") nota("Se cargó el escenario del enlace."); }
    if (errorEstado) nota(errorEstado);
    Marco.refrescar();
  });
})();
