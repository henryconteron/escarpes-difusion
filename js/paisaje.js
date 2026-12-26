/* El escarpe dibujado con su forma verdadera: la misma solución de js/difusion.js que usa el cálculo.
   Función pura: devuelve texto SVG. No hay ninguna curva a mano en el terreno. */
(function (root) {
  "use strict";
  var D = (typeof module !== "undefined" && module.exports) ? require("./difusion.js") : root.Difusion;
  var TINTA = "#1c1a3a";
  // Cielo, pasto, suelo y roca de cada lugar.
  var LUGAR = {
    seco: { cielo: "#cfeaf7", sol: "#ffd24a", piel: "#c9a05a", s1: "#dcb877", s2: "#b98549", s3: "#7d5131" },
    desierto: { cielo: "#ffe6bd", sol: "#ff9d5c", piel: "#e0ab5e", s1: "#edc583", s2: "#cf9250", s3: "#96602f" },
    costa: { cielo: "#c4e9fb", sol: "#ffd24a", piel: "#8fae4b", s1: "#d6b27a", s2: "#a9784a", s3: "#70492f" },
    humedo: { cielo: "#c9e6e3", sol: "#ffffff", piel: "#2f8f4e", s1: "#b4643a", s2: "#8f4527", s3: "#5b2b1b" }
  };
  function n1(v) { return v.toFixed(1); }
  function curva(xs, ys) { return xs.map(function (x, i) { return (i ? "L" : "M") + n1(x) + " " + n1(ys[i]); }).join(""); }
  function planta(tipo, x, y, h) {
    if (tipo === "seco" || tipo === "desierto") return "<path d='M" + n1(x) + " " + n1(y) + "v" + n1(-h) + "M" + n1(x) + " " + n1(y - h * 0.35) + "h" + n1(-h * 0.28) + "v" + n1(-h * 0.3) + "M" + n1(x) + " " + n1(y - h * 0.5) + "h" + n1(h * 0.28) + "v" + n1(-h * 0.26) + "' fill='none' stroke='#3f7d4a' stroke-width='" + n1(h * 0.15) + "' stroke-linecap='round' stroke-linejoin='round'/>";
    if (tipo === "costa") return "<path d='M" + n1(x) + " " + n1(y) + "v" + n1(-h * 0.45) + "' stroke='#5a3c28' stroke-width='" + n1(h * 0.1) + "'/><path d='M" + n1(x - h * 0.2) + " " + n1(y - h * 0.3) + "L" + n1(x) + " " + n1(y - h * 1.15) + "L" + n1(x + h * 0.2) + " " + n1(y - h * 0.3) + "Z' fill='#3e7a45'/>";
    return "<path d='M" + n1(x) + " " + n1(y) + "v" + n1(-h * 0.75) + "' stroke='#4a2c1c' stroke-width='" + n1(h * 0.11) + "'/><g fill='#1f6e3d'><circle cx='" + n1(x) + "' cy='" + n1(y - h) + "' r='" + n1(h * 0.34) + "'/><circle cx='" + n1(x - h * 0.3) + "' cy='" + n1(y - h * 0.78) + "' r='" + n1(h * 0.27) + "'/><circle cx='" + n1(x + h * 0.3) + "' cy='" + n1(y - h * 0.76) + "' r='" + n1(h * 0.27) + "'/></g>";
  }

  /* op: { w, h, a, b, c, kt        semidesplazamiento, pendiente lejana, tangente inicial (Infinity = vertical) y κt
           letra                    tamaño de letra en unidades del dibujo
           lugar                    seco | desierto | costa | humedo
           original                 dibuja la forma del primer día con línea discontinua
           angulo, salto            marca la pendiente máxima y la separación vertical
           datos: {x, z}, par       puntos de un perfil real y los parámetros de su ajuste
           ancho                    semiancho visible en metros }
     Devuelve { svg, exageracion }. */
  function escena(op) {
    var W = op.w, H = op.h, u = op.letra || 14, L = LUGAR[op.lugar] || LUGAR.seco, i, N = 240, xs = [], zs, zi = null;
    var par = op.par || { z0: 0, b: op.b, x0: 0, c: op.c, eventos: [{ a: op.a, kt: op.kt }] }, a = Math.abs(op.a), sem;
    if (op.datos) {
      // Se acerca al escarpe: lo que ocupa, con terreno sin perturbar a los dos lados.
      var d0 = op.datos.x[0], d1 = op.datos.x[op.datos.x.length - 1], ktM = Math.max.apply(null, par.eventos.map(function (e) { return e.kt; })), at = Math.abs(par.eventos.reduce(function (t, e) { return t + e.a; }, 0));
      sem = Math.max(4 * at, 5.5 * Math.sqrt(ktM) + (isFinite(par.c) ? Math.abs(D.semiancho(at, 0, par.c)) || 0 : 0));
      d0 = Math.max(d0, par.x0 - sem); d1 = Math.min(d1, par.x0 + sem);
      var dentro = op.datos.x.map(function (x, k) { return x >= d0 && x <= d1 ? k : -1; }).filter(function (k) { return k >= 0; });
      op.datos = { x: dentro.map(function (k) { return op.datos.x[k]; }), z: dentro.map(function (k) { return op.datos.z[k]; }) };
      for (i = 0; i <= N; i++) xs.push(d0 + (d1 - d0) * i / N); }
    else {
      sem = op.ancho || Math.max(4 * a, 3.2 * Math.sqrt(op.kt) + (isFinite(op.c) ? D.semiancho(op.a, op.b, op.c) || 0 : 0));
      for (i = 0; i <= N; i++) xs.push(-sem + 2 * sem * i / N);
    }
    zs = Array.from(D.perfil(xs, par));
    if (op.original) zi = Array.from(D.perfil(xs, { z0: par.z0, b: par.b, x0: par.x0, c: par.c, quiebre: par.quiebre, eventos: [{ a: par.eventos.reduce(function (s, e) { return s + e.a; }, 0), kt: 0 }] }));
    var todo = zs.concat(zi || [], op.datos ? op.datos.z : []), lo = Math.min.apply(null, todo), hi = Math.max.apply(null, todo);
    // Mismo espacio para el escarpe en todos los tamaños; el terreno ocupa la mitad de abajo.
    var ex = W / (xs[N] - xs[0]), arriba = H * 0.27, abajo = H * 0.66, ey = Math.min((abajo - arriba) / (hi - lo || 1), op.maxExag ? ex * op.maxExag : Infinity), medio = (hi + lo) / 2, ym = (arriba + abajo) / 2;
    function X(v) { return (v - xs[0]) * ex; } function Y(v) { return ym - (v - medio) * ey; }
    var px = xs.map(X), py = zs.map(Y), linea = curva(px, py), s = "";
    function banda(baja, color) { return "<path d='" + curva(px, py.map(function (y) { return y + baja; })) + "L" + W + " " + (H + 4) + "L0 " + (H + 4) + "Z' fill='" + color + "'/>"; }
    s += "<rect width='" + W + "' height='" + H + "' fill='" + L.cielo + "'/><circle cx='" + n1(W * (par.eventos[0].a >= 0 ? 0.14 : 0.86)) + "' cy='" + n1(H * 0.17) + "' r='" + n1(H * 0.065) + "' fill='" + L.sol + "'/>";
    if (!op.datos) [[0.07, 0.17], [0.27, 0.12], [0.93, 0.15]].forEach(function (q) { i = Math.round(q[0] * N); s += planta(op.lugar || "seco", px[i], py[i] + 2, H * q[1]); });
    s += banda(0, L.piel) + banda(H * 0.028, L.s1) + banda(H * 0.13, L.s2) + banda(H * 0.27, L.s3);
    if (zi) s += "<path d='" + curva(px, zi.map(Y)) + "' fill='none' stroke='#fff' stroke-width='" + n1(u * 0.42) + "' stroke-linejoin='round' opacity='.75'/><path d='" + curva(px, zi.map(Y)) + "' fill='none' stroke='" + TINTA + "' stroke-width='" + n1(u * 0.19) + "' stroke-dasharray='" + n1(u * 0.55) + " " + n1(u * 0.4) + "' stroke-linejoin='round'/>";
    if (op.datos) {
      var salto = Math.max(1, Math.ceil(op.datos.x.length / (W / u * 1.1))), pts = "";
      for (i = 0; i < op.datos.x.length; i += salto) pts += "<circle cx='" + n1(X(op.datos.x[i])) + "' cy='" + n1(Y(op.datos.z[i])) + "' r='" + n1(u * 0.24) + "'/>";
      s += "<g fill='#fff' stroke='" + TINTA + "' stroke-width='" + n1(u * 0.09) + "'>" + pts + "</g>";
    }
    s += "<path d='" + linea + "' fill='none' stroke='" + TINTA + "' stroke-width='" + n1(u * 0.24) + "' stroke-linejoin='round' stroke-linecap='round'/>";
    function letrero(x, y, t, ancla) { return "<text x='" + n1(x) + "' y='" + n1(y) + "' text-anchor='" + (ancla || "middle") + "' font-size='" + n1(u) + "' font-weight='800' fill='" + TINTA + "' stroke='#fff' stroke-width='" + n1(u * 0.32) + "' stroke-linejoin='round' paint-order='stroke'>" + t + "</text>"; }
    var A = par.eventos.reduce(function (t, e) { return t + e.a; }, 0), x0 = X(par.x0);
    if (op.salto) {
      // La separación vertical se mide entre las dos superficies prolongadas hasta el centro, no en la cara.
      var zAlta = Y(par.z0 + A), zBaja = Y(par.z0 - A), ext = Math.max(W * 0.1, 3 * u), k1 = par.b * ext / ex * ey, xt = x0;
      s += "<g fill='none' stroke='" + TINTA + "' stroke-width='" + n1(u * 0.13) + "' stroke-dasharray='" + n1(u * 0.2) + " " + n1(u * 0.35) + "' stroke-linecap='round'><path d='M" + n1(x0 - ext) + " " + n1(zAlta + k1) + "L" + n1(x0 + ext) + " " + n1(zAlta - k1) + "M" + n1(x0 - ext) + " " + n1(zBaja + k1) + "L" + n1(x0 + ext) + " " + n1(zBaja - k1) + "'/></g>";
      s += "<path d='M" + n1(xt) + " " + n1(zAlta) + "V" + n1(zBaja) + "' stroke='#fff' stroke-width='" + n1(u * 0.55) + "'/><path d='M" + n1(xt) + " " + n1(Math.min(zAlta, zBaja)) + "V" + n1(Math.max(zAlta, zBaja)) + "' stroke='" + TINTA + "' stroke-width='" + n1(u * 0.26) + "' stroke-linecap='round'/>" + letrero(xt, Math.min(zAlta, zBaja) - u * 0.75, op.salto);
    }
    if (op.angulo) {
      // Tangente en el punto más empinado, con la misma exageración que el dibujo.
      var S = par.b, dx = (xs[N] - xs[0]) / 4000, z2 = D.perfil([par.x0 - dx, par.x0 + dx], par); S = (z2[1] - z2[0]) / (2 * dx);
      var tx = W * 0.13, ty = S * tx / ex * ey, r = Math.min(1, H * 0.2 / Math.abs(ty || 1)); tx *= r; ty *= r;
      s += "<path d='M" + n1(x0 - tx) + " " + n1(Y(par.z0) + ty) + "L" + n1(x0 + tx) + " " + n1(Y(par.z0) - ty) + "' stroke='#fff' stroke-width='" + n1(u * 0.62) + "' stroke-linecap='round'/><path d='M" + n1(x0 - tx) + " " + n1(Y(par.z0) + ty) + "L" + n1(x0 + tx) + " " + n1(Y(par.z0) - ty) + "' stroke='#d6341f' stroke-width='" + n1(u * 0.3) + "' stroke-linecap='round'/>" + letrero(Math.min(W - u, x0 + W * 0.09), Y(par.z0) + u * 1.9, op.angulo, "start");
    }
    var exag = ey / ex;
    return { exageracion: exag, svg: "<svg viewBox='0 0 " + n1(W) + " " + n1(H) + "' role='img' aria-label='" + (op.texto || "Corte del escarpe") + "'>" + s + "</svg>" };
  }
  var API = { escena: escena, LUGAR: LUGAR };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Paisaje = API;
})(this);
