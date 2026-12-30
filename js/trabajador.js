/* Cálculos largos fuera del hilo de la página: malla, Monte Carlo y ajuste. */
/* global importScripts, TEFRA, MODELO */
importScripts("tephra.js" + self.location.search, "modelo.js" + self.location.search);
var T = self.TEFRA, MO = self.MODELO;

self.onmessage = function (ev) {
  var m = ev.data, id = m.id;
  function avance(f) { self.postMessage({ id: id, avance: f }); }
  try {
    var res;
    if (m.tipo === "malla") {
      var Tab = T.preparar(m.p, m.perfil);
      var lim = m.lim || MO.limitesAuto(Tab, m.zp, m.corte, m.maxKm);
      var ml = MO.malla(Tab, lim, m.nx, m.ny, m.zp);
      res = { malla: ml, lim: lim, masaMalla: MO.masaEnRectangulo(Tab, m.zp, lim) };
    } else if (m.tipo === "mcSitios") {
      res = MO.monteCarloSitios(m.p, m.perfil, m.rangos, m.sitios, m.n, m.semilla, avance);
      res.muestras = res.muestras.map(function (s) { return { H: s.p.H, M: s.p.M, phiMed: s.p.phiMed, phiSig: s.p.phiSig, K: s.p.K, FTT: s.p.FTT, vFactor: s.vFactor, dDir: s.dDir }; });
    } else if (m.tipo === "mcMalla") {
      res = MO.monteCarloMalla(m.p, m.perfil, m.rangos, m.lim, m.nx, m.ny, m.zp, m.umbral, m.n, m.semilla, avance);
    } else if (m.tipo === "ajuste") {
      res = MO.ajustar(m.p, m.perfil, m.puntos, m.libres, m.criterio, { reinicios: m.reinicios || 3, maxIt: m.maxIt || 400, alAvanzar: function (n) { self.postMessage({ id: id, evaluaciones: n }); } });
    } else if (m.tipo === "margen") {
      res = MO.margenMasa(m.p, m.perfil, m.puntos, m.criterio, { errorAltura: m.errorAltura, alAvanzar: function (n) { self.postMessage({ id: id, evaluaciones: n }); } });
    }
    self.postMessage({ id: id, resultado: res });
  } catch (e) {
    self.postMessage({ id: id, error: String(e && e.message || e) });
  }
};
