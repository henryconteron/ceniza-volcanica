/* Coordenadas UTM sobre WGS84 con las series de Snyder (1987), USGS Professional Paper 1395. */
(function (root) {
  "use strict";
  var a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep2 = e2 / (1 - e2), k0 = 0.9996, r = Math.PI / 180;
  function zona(lon) { return Math.min(60, Math.floor((lon + 180) / 6) + 1); }
  function M(phi) {
    return a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * phi - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * phi) +
      (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * phi) - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * phi));
  }
  function aUTM(lat, lon, z) {
    var phi = lat * r, l0 = ((z - 1) * 6 - 180 + 3) * r, l = lon * r;
    var dl = l - l0;
    if (Math.abs(dl) > Math.PI) dl -= Math.sign(dl) * 2 * Math.PI;
    var N = a / Math.sqrt(1 - e2 * Math.sin(phi) * Math.sin(phi)), t = Math.tan(phi) * Math.tan(phi), c = ep2 * Math.cos(phi) * Math.cos(phi), A = Math.cos(phi) * dl;
    var E = k0 * N * (A + (1 - t + c) * Math.pow(A, 3) / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep2) * Math.pow(A, 5) / 120) + 500000;
    var Nn = k0 * (M(phi) + N * Math.tan(phi) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * Math.pow(A, 4) / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep2) * Math.pow(A, 6) / 720));
    return { E: E, N: lat < 0 ? Nn + 1e7 : Nn, sur: lat < 0 };
  }
  function aGeo(E, N, z, sur) {
    var x = E - 500000, y = sur ? N - 1e7 : N, l0 = ((z - 1) * 6 - 180 + 3) * r;
    var mu = y / k0 / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    var p1 = mu + (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) +
      (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu) + (1097 * Math.pow(e1, 4) / 512) * Math.sin(8 * mu);
    var N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) * Math.sin(p1)), T1 = Math.tan(p1) * Math.tan(p1), C1 = ep2 * Math.cos(p1) * Math.cos(p1);
    var R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(p1) * Math.sin(p1), 1.5), D = x / (N1 * k0);
    var lat = p1 - (N1 * Math.tan(p1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4) / 24 +
      (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6) / 720);
    var lon = l0 + (D - (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5) / 120) / Math.cos(p1);
    if (Math.abs(lon) > Math.PI) lon -= Math.sign(lon) * 2 * Math.PI;
    return [lat / r, lon / r];
  }
  var api = { zona: zona, aUTM: aUTM, aGeo: aGeo };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.UTM = api;
})(this);
