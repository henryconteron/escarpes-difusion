/* Perfiles de ejemplo sintéticos (reproducibles): se generan con el propio modelo y ruido
   gaussiano de semilla fija, así que su κt verdadero se conoce. */
(function (root) {
  "use strict";
  var nodo = typeof module !== "undefined" && module.exports;
  var D = nodo ? require("./difusion.js") : root.Difusion;
  var A = nodo ? require("./ajuste.js") : root.Ajuste;

  function tan(g) { return Math.tan(g * Math.PI / 180); }
  function rango(x0, x1, paso) { var o = []; for (var v = x0; v <= x1 + 1e-9; v += paso) o.push(+v.toFixed(6)); return o; }
  function csv(filas, cab) { return cab + "\n" + filas.map(function (f) { return f.join(","); }).join("\n"); }

  function sintetico(p, x, sigma, semilla) {
    var r = A.rng(semilla), z = D.perfil(x, p);
    return Array.prototype.map.call(z, function (v) { return v + sigma * A.normal(r); });
  }

  // Perfil "visto" por un DEM de píxel delta: promedio del píxel (rectángulo) y luego
  // interpolación lineal entre centros de píxel, muestreada cada 'paso' metros.
  function comoDEM(p, x0, x1, delta, paso, sigma, semilla) {
    var fino = rango(x0 - 3 * delta, x1 + 3 * delta, delta / 50), zf = D.perfil(fino, p);
    var centros = [], zc = [];
    for (var c = x0 - 2 * delta; c <= x1 + 2 * delta; c += delta) {
      var s = 0, n = 0;
      for (var i = 0; i < fino.length; i++) if (fino[i] >= c - delta / 2 && fino[i] < c + delta / 2) { s += zf[i]; n++; }
      centros.push(c); zc.push(s / n);
    }
    var xs = rango(x0, x1, paso), r = A.rng(semilla);
    var z = xs.map(function (x) {
      var k = Math.floor((x - centros[0]) / delta), t = (x - centros[k]) / delta;
      return zc[k] * (1 - t) + zc[k + 1] * t + sigma * A.normal(r);
    });
    return { x: xs, z: z };
  }

  var VERDAD = {
    uno: { kt: 12, dosA: 3, b: 0.06, ang: 33 },
    varios: { kt: 12, ang: 33 },
    dos: { ktViejo: 40, ktJoven: 4, dosAViejo: 2, dosAJoven: 1.5, ang: 33 },
    dem: { kt: 12, pixel: 5, sesgoBilineal: 25 / 8 }
  };

  function generar(nombre) {
    var x = rango(0, 80, 0.5), filas = [];
    if (nombre === "uno") {
      var z = sintetico({ z0: 100, b: 0.06, x0: 40, c: tan(33), eventos: [{ a: 1.5, kt: 12 }] }, x, 0.03, 11);
      x.forEach(function (v, i) { filas.push([v, z[i].toFixed(3)]); });
      return { texto: csv(filas, "distancia_m,elevacion_m"), origen: "campo", nota: "Escarpe sintético: 2a = 3 m, b = 0.06, cara inicial de 33°, κt = 12 m² y ruido de 3 cm." };
    }
    if (nombre === "varios") {
      [[2.6, 0.05, 38, 21], [3.1, 0.07, 41, 22], [2.9, 0.06, 40, 23]].forEach(function (q, k) {
        var zz = sintetico({ z0: 100, b: q[1], x0: q[2], c: tan(33), eventos: [{ a: q[0] / 2, kt: 12 }] }, x, 0.04, q[3]);
        x.forEach(function (v, i) { filas.push([k + 1, v, zz[i].toFixed(3)]); });
      });
      return { texto: csv(filas, "perfil,distancia_m,elevacion_m"), origen: "campo", nota: "Tres perfiles sintéticos del mismo escarpe (κt = 12 m², 2a de 2.6 a 3.1 m, ruido de 4 cm)." };
    }
    if (nombre === "dos") {
      var x2 = rango(0, 100, 0.5);
      var z2 = sintetico({ z0: 100, b: 0.05, x0: 50, c: tan(33), eventos: [{ a: 1.0, kt: 40 }, { a: 0.75, kt: 4 }] }, x2, 0.02, 31);
      x2.forEach(function (v, i) { filas.push([v, z2[i].toFixed(3)]); });
      return { texto: csv(filas, "distancia_m,elevacion_m"), origen: "campo", eventos: 2, fraccion: 43, nota: "Escarpe sintético compuesto: un evento antiguo de 2 m (κt = 40 m²) y uno reciente de 1.5 m (κt = 4 m², 43 % del total), ruido de 2 cm." };
    }
    if (nombre === "dem") {
      var d = comoDEM({ z0: 100, b: 0.06, x0: 40, c: tan(33), eventos: [{ a: 1.5, kt: 12 }] }, 0, 80, 5, 1, 0.05, 41);
      d.x.forEach(function (v, i) { filas.push([v, d.z[i].toFixed(3)]); });
      return { texto: csv(filas, "distancia_m,elevacion_m"), origen: "dem", pixel: 5, nota: "El mismo escarpe (κt = 12 m²) visto por un DEM de 5 m e interpolado cada metro: el DEM lo suaviza y el ajuste da κt de más si no se corrige (Δ²/8 ≈ 3.1 m² con interpolación bilineal)." };
    }
    return null;
  }

  var API = { generar: generar, VERDAD: VERDAD, comoDEM: comoDEM, sintetico: sintetico, rango: rango };
  if (nodo) module.exports = API; else root.Ejemplos = API;
})(this);
