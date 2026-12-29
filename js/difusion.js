/* Modelo de difusión de escarpes: soluciones analíticas (difusión lineal) y numéricas
   (difusión lineal y no lineal) para un escarpe con pendiente lejana b.
   Convenciones: x en metros a lo largo del perfil, z en metros; 2a = desplazamiento
   vertical del terreno (a = semidesplazamiento, con signo: a > 0 si el terreno sube
   hacia +x); kt = κ·t en m²; c = tangente del ángulo inicial de la cara del escarpe. */
(function (root) {
  "use strict";

  var RAIZ_PI = Math.sqrt(Math.PI);

  // ---------------------------------------------------------------- erf / erfc
  // |x| < 2.5: serie de términos positivos erf(x) = (2/√π) e^{-x²} Σ 2ⁿ x^{2n+1} / (1·3·…·(2n+1))
  // (Abramowitz y Stegun 7.1.6), sin cancelación. |x| ≥ 2.5: fracción continua de erfc
  // (A y S 7.1.14) evaluada con el algoritmo de Lentz. Error relativo < 1e-14 (ver pruebas).
  function erfSerie(x) {
    var x2 = x * x, termino = x, suma = x, n = 0;
    while (Math.abs(termino) > 1e-17 * Math.abs(suma) && n < 200) {
      n++;
      termino *= 2 * x2 / (2 * n + 1);
      suma += termino;
    }
    return 2 / RAIZ_PI * Math.exp(-x2) * suma;
  }
  function erfcFraccion(x) { // x > 0
    // erfc(x) = e^{-x²}/√π · 1/(x + (1/2)/(x + 1/(x + (3/2)/(x + 2/(x + …)))))
    var tiny = 1e-300, f = x, C = x, D = 0, k, a, delta;
    for (k = 1; k < 300; k++) {
      a = k / 2;
      D = x + a * D; if (D === 0) D = tiny; D = 1 / D;
      C = x + a / C; if (C === 0) C = tiny;
      delta = C * D; f *= delta;
      if (Math.abs(delta - 1) < 1e-16) break;
    }
    return Math.exp(-x * x) / RAIZ_PI / f;
  }
  function erf(x) {
    if (x !== x) return NaN;
    var ax = Math.abs(x);
    if (ax < 2.5) return erfSerie(x);
    if (ax > 6) return x > 0 ? 1 : -1;
    var r = 1 - erfcFraccion(ax);
    return x > 0 ? r : -r;
  }
  function erfc(x) {
    if (x < 2.5) return 1 - erf(x);
    if (x > 27) return 0;
    return erfcFraccion(x);
  }

  // F(u) = u·erf(u/s) + (s/√π)·exp(-u²/s²), integral de erf(u/s); con s = 0, F(u) = |u|.
  function F(u, s) {
    if (s <= 0) return Math.abs(u);
    var r = u / s;
    return u * erf(r) + s / RAIZ_PI * Math.exp(-r * r);
  }

  // Semiancho de la cara inicial: la cara tiene pendiente ±c y el escarpe sube 2a sobre
  // un fondo de pendiente b, así que la pendiente "en exceso" es (c - signo(a)·b).
  function semiancho(a, b, c) {
    if (!isFinite(c)) return 0;
    var exceso = c - (a >= 0 ? 1 : -1) * b;
    if (exceso <= 0) return Infinity;
    return Math.abs(a) / exceso;
  }

  // Perfil de un evento, sin el fondo: excedente e(x) que se suma a z0 + b·(x - x0).
  // Difusión lineal de una rampa de pendiente (c - b) en |x| < d (convolución con el núcleo
  // gaussiano de varianza 2κt). Para c → ∞ (cara vertical) se reduce a a·erf(x / 2√κt).
  function excedente(x, a, kt, d) {
    var s = 2 * Math.sqrt(Math.max(kt, 0));
    if (a === 0) return 0;
    if (d === 0 || (s > 0 && d < 1e-7 * s)) {
      if (s === 0) return x > 0 ? a : (x < 0 ? -a : 0);
      return a * erf(x / s);
    }
    if (!isFinite(d)) return NaN;
    return a / (2 * d) * (F(x + d, s) - F(x - d, s));
  }

  // Pendiente del excedente en x (derivada analítica).
  function pendienteExcedente(x, a, kt, d) {
    var s = 2 * Math.sqrt(Math.max(kt, 0));
    if (d === 0 || (s > 0 && d < 1e-7 * s)) {
      if (s === 0) return x === 0 ? Infinity * Math.sign(a) : 0;
      return a * 2 / (RAIZ_PI * s) * Math.exp(-(x / s) * (x / s));
    }
    if (s === 0) return Math.abs(x) < d ? a / d : 0;
    return a / (2 * d) * (erf((x + d) / s) - erf((x - d) / s));
  }

  // Modelo completo: eventos = [{a, kt}] (el más antiguo primero o en cualquier orden;
  // cada uno con su semidesplazamiento y su degradación acumulada). Todos comparten x0.
  // p = {z0, b, x0, c, eventos}. Superposición lineal (cada evento parte de una rampa
  // de pendiente c sobre el fondo).
  function perfil(xs, p) {
    var n = xs.length, z = new Float64Array(n), ev = p.eventos, i, k;
    var ds = ev.map(function (e) { return semiancho(e.a, p.b, p.c); });
    // Quiebre opcional de la pendiente lejana en x0 (pendiente b - m a la izquierda y
    // b + m a la derecha), difundido con el κt del evento más antiguo: m·F(u, 2√κt).
    var m = p.quiebre || 0, sq = 0;
    if (m) sq = 2 * Math.sqrt(Math.max.apply(null, ev.map(function (e) { return e.kt; })));
    for (i = 0; i < n; i++) {
      var u = xs[i] - p.x0, v = p.z0 + p.b * u;
      for (k = 0; k < ev.length; k++) v += excedente(u, ev[k].a, ev[k].kt, ds[k]);
      if (m) v += m * F(u, sq);
      z[i] = v;
    }
    return z;
  }

  // Pendiente máxima (en x0) de un evento: tanθ = b + (c - b)·erf(d / 2√κt);
  // con cara vertical, b + a / √(πκt) (Hanks et al., 1984, ec. 8).
  function pendienteCentro(a, b, c, kt) {
    var d = semiancho(a, b, c);
    var sg = a >= 0 ? 1 : -1;
    return b + sg * Math.abs(pendienteExcedente(0, Math.abs(a), kt, d));
  }

  // Inversa: κt a partir del semidesplazamiento, la pendiente lejana y la pendiente máxima
  // (método de la pendiente en el punto medio). Para cara vertical es explícita:
  // κt = a² / (π (tanθ - b)²). Con cara finita se resuelve por bisección en log κt.
  function ktDesdePendiente(a, b, c, tanMax) {
    a = Math.abs(a);
    var exceso = tanMax - b;
    if (!(exceso > 0)) return Infinity;
    if (!isFinite(c)) return a * a / (Math.PI * exceso * exceso);
    if (exceso >= c - b) return 0;
    if (a === 0) return 0;
    // erf(u) ≤ 2u/√π. La solución vertical es una cota superior que
    // se escala con a², incluso con pendientes casi iguales.
    var maxKt = (a / exceso) * (a / exceso) / Math.PI;
    if (!isFinite(maxKt) || maxKt === 0) return maxKt;
    var hi = Math.log10(maxKt), lo = hi - 16;
    for (var it = 0; it < 200; it++) {
      var mid = (lo + hi) / 2, kt = Math.pow(10, mid);
      var e = (c - b) * erf((a / (c - b)) / (2 * Math.sqrt(kt)));
      if (e > exceso) lo = mid; else hi = mid;
    }
    return Math.pow(10, (lo + hi) / 2);
  }

  // Aproximación de Hanks et al. (1984, ec. 21) para la pendiente máxima con cara inicial α:
  // tanθ ≈ (α - β)·erf(a / (2α√κt)) + β. (Solo para comparar; la herramienta usa la forma exacta.)
  function pendienteCentroHanks21(a, beta, alfa, kt) {
    return (alfa - beta) * erf(a / (alfa * 2 * Math.sqrt(kt))) + beta;
  }

  // ---------------------------------------------------------------- solución numérica
  // ∂z/∂t = -∂q/∂x con q = -K·g(S)·S, S = ∂z/∂x. Ley lineal: g = 1. Ley de Andrews y
  // Bucknam (1987): g = 1 + 5S². Ley de Roering et al. (1999): g = 1/(1 - (S/Sc)²).
  // Diferencias finitas explícitas, conservativas, en malla uniforme; bordes con la
  // pendiente lejana fija (flujo de entrada = flujo de salida en los extremos, el fondo no
  // cambia). Se integra en "tiempo" τ = K·t (m²), así que el resultado depende solo de Kt.
  function leyTransporte(nombre, Sc) {
    if (nombre === "andrews-bucknam") return function (S) { return 1 + 5 * S * S; };
    if (nombre === "roering") return function (S) {
      var r = S / Sc; var den = 1 - r * r;
      return den > 0.01 ? 1 / den : 100;
    };
    return function () { return 1; };
  }
  // Derivada del flujo, d(g·S)/dS: es la difusividad efectiva que limita el paso de tiempo.
  // No basta con g: en Andrews y Bucknam es 1 + 15S², hasta tres veces mayor.
  function difusividad(nombre, Sc) {
    if (nombre === "andrews-bucknam") return function (S) { return 1 + 15 * S * S; };
    if (nombre === "roering") return function (S) {
      var r2 = (S / Sc) * (S / Sc), den = 1 - r2;
      return den > 0.01 ? (1 + r2) / (den * den) : 100;
    };
    return function () { return 1; };
  }

  // z0: array inicial en malla con paso dx. Devuelve instantáneas en los τ pedidos (ordenados).
  function integrar(z0, dx, taus, opciones) {
    opciones = opciones || {};
    var g = leyTransporte(opciones.ley || "lineal", opciones.Sc || 1.25);
    var dg = difusividad(opciones.ley || "lineal", opciones.Sc || 1.25);
    var n = z0.length, z = Float64Array.from(z0), q = new Float64Array(n + 1);
    var bIzq = (z0[1] - z0[0]) / dx, bDer = (z0[n - 1] - z0[n - 2]) / dx;
    var salida = [], t = 0, j = 0, seguridad = opciones.seguridad || 0.4;
    var orden = taus.slice().sort(function (p, r) { return p - r; });
    while (j < orden.length) {
      // flujos en las caras internas
      var dmax = 1, i, S;
      for (i = 1; i < n; i++) {
        S = (z[i] - z[i - 1]) / dx;
        var di = dg(S); if (di > dmax) dmax = di;
        q[i] = -g(S) * S;
      }
      q[0] = -g(bIzq) * bIzq; q[n] = -g(bDer) * bDer;
      var dt = seguridad * dx * dx / dmax;      // explícito: estable si dt·dmax/dx² ≤ 0.5
      if (t + dt >= orden[j]) dt = orden[j] - t;
      if (dt > 0) for (i = 0; i < n; i++) z[i] -= dt / dx * (q[i + 1] - q[i]);
      t += dt;
      while (j < orden.length && t >= orden[j] - 1e-12) { salida.push({ tau: orden[j], z: Float64Array.from(z) }); j++; }
    }
    return salida;
  }

  // Perfil inicial en una malla (para el modelo numérico): fondo + rampa de pendiente c.
  function perfilInicial(xs, z0, b, x0, a, c) {
    var d = semiancho(a, b, c);
    return Array.prototype.map.call(xs, function (x) {
      var u = x - x0, e;
      if (d === 0) e = u > 0 ? a : (u < 0 ? -a : 0);
      else e = Math.abs(u) >= d ? (u > 0 ? a : -a) : a * u / d;
      return z0 + b * u + e;
    });
  }

  // ---------------------------------------------------------------- resolución del DEM
  // La solución lineal es el escalón inicial convolucionado con una gaussiana de varianza
  // 2κt; un suavizado adicional de varianza σ² equivale a sumar σ²/2 a κt. Un píxel de
  // lado Δ promedia con un núcleo rectangular (σ² = Δ²/12); la interpolación bilineal
  // agrega un núcleo triangular de semiancho Δ (σ² = Δ²/6).
  function ktSesgoDEM(delta, modo) {
    if (!(delta > 0) || modo === "ninguno") return 0;
    if (modo === "pixel") return delta * delta / 24;
    if (modo === "bilineal") return delta * delta / 8;
    return 0;
  }

  var API = {
    erf: erf, erfc: erfc, F: F, semiancho: semiancho, excedente: excedente,
    pendienteExcedente: pendienteExcedente, perfil: perfil, pendienteCentro: pendienteCentro,
    ktDesdePendiente: ktDesdePendiente, pendienteCentroHanks21: pendienteCentroHanks21,
    integrar: integrar, perfilInicial: perfilInicial, leyTransporte: leyTransporte, ktSesgoDEM: ktSesgoDEM
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.Difusion = API;
})(this);
