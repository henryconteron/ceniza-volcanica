/* Proyección local (km) alrededor de un origen, con los radios de curvatura
   del elipsoide WGS84 en la latitud del origen. Error menor que 0.5 % hasta
   unos 300 km del origen en latitudes ecuatoriales. */
(function (root) {
  "use strict";
  var A = 6378.137, E2 = 0.00669437999014;   // km, WGS84
  function longitud(lon) {
    lon %= 360;
    return lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon;
  }
  function radios(lat0) {
    var s = Math.sin(lat0 * Math.PI / 180), w = 1 - E2 * s * s;
    return { M: A * (1 - E2) / Math.pow(w, 1.5), N: A / Math.sqrt(w) };
  }
  function Proyeccion(lon0, lat0) {
    var r = radios(lat0), c = Math.cos(lat0 * Math.PI / 180), k = Math.PI / 180;
    return {
      lon0: lon0, lat0: lat0,
      aKm: function (lon, lat) { return [longitud(lon - lon0) * k * r.N * c, (lat - lat0) * k * r.M]; },
      // Leaflet necesita longitudes continuas a ambos lados de la línea de fecha.
      aGeo: function (e, n) { return [lon0 + e / (k * r.N * c), lat0 + n / (k * r.M)]; }
    };
  }
  /* Azimut (°) y distancia (km) entre dos puntos, en la proyección de su punto medio. */
  function rumboDistancia(lon1, lat1, lon2, lat2) {
    var medio = (lat1 + lat2) / 2, r = radios(medio), k = Math.PI / 180;
    var de = longitud(lon2 - lon1) * k * r.N * Math.cos(medio * k), dn = (lat2 - lat1) * k * r.M;
    return { az: ((Math.atan2(de, dn) * 180 / Math.PI) + 360) % 360, d: Math.hypot(de, dn) };
  }
  // De la polilínea continua [lat, lon] del mapa a tramos GeoJSON [lon, lat].
  // RFC 7946 §3.1.9. El corte aparece con signo opuesto en el tramo siguiente.
  function tramosGeoJSON(linea) {
    var partes = [], tramo = [];
    function cerrar() { if (tramo.length > 1) partes.push(tramo); tramo = []; }
    linea.forEach(function (p) {
      var lon = longitud(p[1]), lat = p[0], a = tramo[tramo.length - 1];
      if (a && Math.abs(lon - a[0]) > 180) {
        var borde = a[0] > 0 ? 180 : -180;
        var salto = lon + 2 * borde - a[0];
        if (salto === 0) lon = a[0]; // Mismo meridiano con dos signos.
        else {
          var y = a[1] + (lat - a[1]) * (borde - a[0]) / salto;
          if (a[0] !== borde) tramo.push([borde, y]);
          cerrar();
          tramo.push([-borde, y]);
          if (lon === -borde) return;
        }
      }
      tramo.push([lon, lat]);
    });
    cerrar();
    return partes;
  }
  var api = { Proyeccion: Proyeccion, rumboDistancia: rumboDistancia, longitud: longitud, tramosGeoJSON: tramosGeoJSON };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GEO = api;
})(this);
