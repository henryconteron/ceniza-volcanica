/* Perfil de viento desde la respuesta de Open-Meteo (modelo GFS, niveles de presión). */
(function (root) {
  "use strict";
  var NIVELES_HPA = [1000, 975, 950, 925, 900, 875, 850, 825, 800, 775, 750, 725, 700, 675, 650, 625, 600, 575, 550, 525, 500,
    475, 450, 425, 400, 375, 350, 325, 300, 275, 250, 225, 200, 175, 150, 125, 100, 70, 50, 40, 30, 20, 15, 10];
  /* Convierte la respuesta de Open-Meteo a un perfil (altura geopotencial, rapidez, dirección hacia donde va). */
  function perfilOpenMeteo(j) {
    var h = j.hourly || {}, out = [];
    NIVELES_HPA.forEach(function (p) {
      var z = (h["geopotential_height_" + p + "hPa"] || [])[0], v = (h["wind_speed_" + p + "hPa"] || [])[0], d = (h["wind_direction_" + p + "hPa"] || [])[0];
      if (Number.isFinite(z) && Number.isFinite(v) && v >= 0 && Number.isFinite(d) && d >= 0 && d <= 360)
        out.push({ z: Math.round(z), v: v, dir: (d + 180) % 360 });
    });
    return out.sort(function (a, b) { return a.z - b.z; });
  }
  var api = { NIVELES_HPA: NIVELES_HPA, perfilOpenMeteo: perfilOpenMeteo };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.METEO = api;
})(this);
