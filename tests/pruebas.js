/* Pruebas de la herramienta de edad de escarpes. Uso: node tests/pruebas.js (Node 18+).
   La prueba de cobertura de intervalos tarda ~20 s; con --rapido se omite. */
"use strict";
var path = require("path");
var D = require(path.join(__dirname, "../js/difusion.js"));
var A = require(path.join(__dirname, "../js/ajuste.js"));
var P = require(path.join(__dirname, "../js/perfil.js"));
var E = require(path.join(__dirname, "../js/ejemplos.js"));
var K = require(path.join(__dirname, "../js/kappa.js"));
var ERF = require(path.join(__dirname, "erf_referencia.json"));
var rapido = process.argv.indexOf("--rapido") >= 0;

var total = 0, fallas = 0;
function ok(cond, msg) { total++; if (!cond) { fallas++; console.log("FALLA: " + msg); } }
function cerca(a, b, tol, msg) { ok(Math.abs(a - b) <= tol, msg + " (" + a + " vs " + b + ")"); }
function rel(a, b, tol, msg) { ok(Math.abs(a - b) <= tol * Math.abs(b), msg + " (" + a + " vs " + b + ")"); }
function tan(g) { return Math.tan(g * Math.PI / 180); }
function rango(a, b, p) { var o = []; for (var v = a; v <= b + 1e-9; v += p) o.push(v); return o; }
function seccion(t) { console.log("· " + t); }

// ------------------------------------------------------------------ 1. erf
seccion("erf y erfc contra la biblioteca matemática de Python");
ERF.forEach(function (f) {
  var x = f[0];
  if (f[1] === 0) ok(D.erf(x) === 0, "erf(0)"); else rel(D.erf(x), f[1], 2e-15, "erf(" + x + ")");
  if (x > -1) rel(D.erfc(x), f[2], 1e-12, "erfc(" + x + ")");
});
ok(D.erf(-3.3) === -D.erf(3.3), "erf impar");

// ------------------------------------------------------------------ 2. F y excedente
seccion("Propiedades de la solución analítica");
cerca(D.F(-3.7, 0), 3.7, 0, "F(u, 0) = |u|");
[0.3, 1, 4].forEach(function (s) {
  [-2, -0.4, 0, 0.7, 3].forEach(function (u) {
    var h = 1e-6, der = (D.F(u + h, s) - D.F(u - h, s)) / (2 * h);
    cerca(der, D.erf(u / s), 1e-8, "F' = erf(u/s), s=" + s + " u=" + u);
  });
  cerca(D.F(40 * s, s), 40 * s, 1e-9, "F(u) → |u| lejos, s=" + s);
});
[[2, 0.05, tan(33), 7], [-3, 0.1, tan(30), 20], [1, -0.08, tan(35), 1.5]].forEach(function (q) {
  var a = q[0], b = q[1], c = q[2], kt = q[3], d = D.semiancho(a, b, c);
  [-6, -1.3, 0.4, 2.2, 9].forEach(function (x) {
    cerca(D.excedente(-x, a, kt, d), -D.excedente(x, a, kt, d), 1e-12, "antisimetría a=" + a + " x=" + x);
    var h = 1e-5, der = (D.excedente(x + h, a, kt, d) - D.excedente(x - h, a, kt, d)) / (2 * h);
    cerca(der, D.pendienteExcedente(x, a, kt, d), 1e-7, "derivada analítica a=" + a + " x=" + x);
  });
  cerca(D.excedente(500, a, kt, d), a, 1e-9, "excedente lejos = a (a=" + a + ")");
  var x0 = d * 0.5, ini = D.excedente(x0, a, 0, d);
  cerca(ini, a * x0 / d, 1e-12, "κt = 0 da la rampa inicial (a=" + a + ")");
  cerca(D.excedente(d * 1.5, a, 0, d), a, 1e-12, "κt = 0, fuera de la cara = a");
});
// cara casi vertical → solución erf (Hanks et al., 1984, ec. 6)
[0.5, 3, 30].forEach(function (kt) {
  [-4, -0.5, 0.3, 2].forEach(function (x) {
    var d = D.semiancho(1.5, 0.05, 1e7);
    cerca(D.excedente(x, 1.5, kt, d), 1.5 * D.erf(x / (2 * Math.sqrt(kt))), 1e-6, "c → ∞ igual a erf, κt=" + kt + " x=" + x);
  });
});

// ------------------------------------------------------------------ 3. pendiente máxima
seccion("Pendiente en el punto medio (Hanks et al., 1984)");
[[1, 0, 4], [2.5, 0.1, 16], [6, 0.05, 50]].forEach(function (q) {
  var a = q[0], b = q[1], kt = q[2];
  cerca(D.pendienteCentro(a, b, Infinity, kt), b + a / Math.sqrt(Math.PI * kt), 1e-14, "ec. 8 vertical a=" + a);
  cerca(D.ktDesdePendiente(a, b, Infinity, b + a / Math.sqrt(Math.PI * kt)), kt, 1e-9 * kt, "inversa vertical a=" + a);
  var c = tan(33), s = D.pendienteCentro(a, b, c, kt);
  rel(D.ktDesdePendiente(a, b, c, s), kt, 1e-9, "inversa con cara de 33°, a=" + a);
  cerca(s, b + (c - b) * D.erf(D.semiancho(a, b, c) / (2 * Math.sqrt(kt))), 1e-14, "tanθ = b + (c−b) erf(d/2√κt)");
});
// la ec. 21 de Hanks (semiancho a/α) equivale exactamente a la exacta con κt·(α/(α−β))²
[[0.6, 0.1], [0.5, 0.1], [0.7, 0.1], [0.65, 0.04]].forEach(function (q) {
  var al = q[0], be = q[1];
  [0.5, 1, 2, 4, 6].forEach(function (a) {
    [9, 16, 25].forEach(function (kt) {
      cerca(D.pendienteCentroHanks21(a, be, al, kt), D.pendienteCentro(a, be, al, kt * Math.pow(al / (al - be), 2)), 1e-13, "Hanks ec. 21 ↔ exacta, α=" + al + " β=" + be + " a=" + a + " κt=" + kt);
    });
  });
});
cerca(16 * Math.pow(0.6 / 0.5, 2), 23.04, 1e-12, "Bonneville: κt = 16 m² (ec. 21) equivale a 23.04 m² exacto");

// ------------------------------------------------------------------ 4. solución numérica independiente
seccion("Solución analítica contra diferencias finitas");
[[2.5, 0.08, tan(35)], [-3, 0.12, tan(30)], [1.2, -0.05, tan(33)], [2, 0, tan(25)]].forEach(function (q) {
  var a = q[0], b = q[1], c = q[2], dx = 0.05, xs = rango(-80, 80, dx);
  var z0 = D.perfilInicial(xs, 10, b, 0, a, c), out = D.integrar(z0, dx, [2, 10, 40]);
  out.forEach(function (o) {
    var za = D.perfil(xs, { z0: 10, b: b, x0: 0, c: c, eventos: [{ a: a, kt: o.tau }] }), e = 0;
    for (var i = 0; i < xs.length; i++) if (Math.abs(xs[i]) < 50) e = Math.max(e, Math.abs(za[i] - o.z[i]));
    ok(e < 2e-4 * Math.abs(2 * a), "analítica = numérica, a=" + a + " b=" + b + " κt=" + o.tau + " (dif máx " + e.toExponential(2) + " m)");
  });
});
(function () {
  var dx = 0.02, xs = rango(-60, 60, dx), z0 = D.perfilInicial(xs, 0, 0.05, 0, 2, Infinity);
  var o = D.integrar(z0, dx, [10])[0], za = D.perfil(xs, { z0: 0, b: 0.05, x0: 0, c: Infinity, eventos: [{ a: 2, kt: 10 }] }), e = 0;
  for (var i = 0; i < xs.length; i++) if (Math.abs(xs[i]) < 40) e = Math.max(e, Math.abs(za[i] - o.z[i]));
  ok(e < 0.01, "cara vertical: analítica = numérica salvo el escalón de la malla (dif " + e.toExponential(2) + " m)");
  // conservación de masa (la pendiente lejana es la misma a ambos lados)
  var s0 = 0, s1 = 0; for (i = 0; i < xs.length; i++) { s0 += z0[i]; s1 += o.z[i]; }
  cerca(s1 * dx, s0 * dx, 1e-6, "el esquema numérico conserva la masa");
})();
// Leyes no lineales: el paso de tiempo tiene que ser estable. Con el paso de antes (que
// usaba g y no la derivada del flujo) salían dientes de sierra de 4 a 10 cm.
[["andrews-bucknam", 1.5, 0.05, 0.7, 4], ["andrews-bucknam", 4, 0.1, 0.6, 20], ["andrews-bucknam", 3, 0.05, tan(35), 2],
  ["roering", 1.5, 0.05, 0.7, 4], ["roering", 3, 0.05, tan(35), 2]].forEach(function (q) {
  var dx = 0.2, xs = rango(-60, 60, dx), z0 = D.perfilInicial(xs, 0, q[2], 0, q[1], q[3]);
  var z = D.integrar(z0, dx, [q[4]], { ley: q[0] })[0].z;
  var fino = D.integrar(z0, dx, [q[4]], { ley: q[0], seguridad: 0.05 })[0].z, e = 0, sube = 0;
  for (var i = 0; i < xs.length; i++) e = Math.max(e, Math.abs(z[i] - fino[i]));
  // la pendiente crece hasta el centro y luego baja: sin oscilaciones
  for (i = 2; i < xs.length; i++) {
    var d2 = (z[i] - 2 * z[i - 1] + z[i - 2]) / dx;
    if (Math.abs(xs[i - 1]) > dx && d2 * xs[i - 1] > 1e-6) sube++;
  }
  ok(e < 1e-3, q[0] + " a=" + q[1] + ": no depende del paso de tiempo (dif " + e.toExponential(1) + " m)");
  ok(sube === 0, q[0] + " a=" + q[1] + ": sin oscilaciones");
});
// superposición de eventos
(function () {
  var xs = rango(-30, 30, 0.7), c = tan(33);
  var dos = D.perfil(xs, { z0: 0, b: 0.04, x0: 1, c: c, eventos: [{ a: 1, kt: 20 }, { a: 0.6, kt: 3 }] });
  var e1 = D.perfil(xs, { z0: 0, b: 0.04, x0: 1, c: c, eventos: [{ a: 1, kt: 20 }] }), e2 = D.perfil(xs, { z0: 0, b: 0, x0: 1, c: c, eventos: [{ a: 0.6, kt: 3 }] });
  var m = 0; // el segundo usa b = 0.04 en su semiancho: corregir comparando con su propio semiancho
  var d2 = D.semiancho(0.6, 0.04, c);
  for (var i = 0; i < xs.length; i++) m = Math.max(m, Math.abs(dos[i] - e1[i] - D.excedente(xs[i] - 1, 0.6, 3, d2)));
  ok(m < 1e-12 && e2.length === xs.length, "dos eventos = suma de los dos excedentes");
})();

// ------------------------------------------------------------------ 5. ajuste
seccion("Ajuste de perfiles sintéticos");
var r0 = A.rng(2026);
[[Infinity, 10, 2, 0.05, 0.05], [35, 10, 2, 0.05, 0.05], [33, 40, -4, 0.1, 0.1], [30, 3, 1, -0.03, 0.03], [33, 120, 5, 0.08, 0.05]].forEach(function (q) {
  var ang = q[0], kt = q[1], a = q[2], b = q[3], sg = q[4], c = isFinite(ang) ? tan(ang) : Infinity;
  var x = rango(-60, 60, 0.5);
  var z = Array.from(D.perfil(x, { z0: 100, b: b, x0: 3.2, c: c, eventos: [{ a: a, kt: kt }] }), function (v) { return v + sg * A.normal(r0); });
  var R = A.ajustarPerfil(x, z, { angulos: [ang] }), m = R.central.ajuste.mejor, C = A.combinar([R]);
  var iv = C.porAngulo[0].intervalo95;
  ok(iv.lo <= kt && kt <= iv.hi, "κt verdadero dentro del 95 % (ángulo " + ang + ", κt " + kt + ": " + iv.lo.toFixed(2) + "–" + iv.hi.toFixed(2) + ")");
  rel(m.kt, kt, 0.08, "κt recuperado (ángulo " + ang + ", κt " + kt + ")");
  rel(m.a, a, 0.04, "a recuperado (κt " + kt + ")");
  cerca(m.b, b, 0.01, "b recuperado (κt " + kt + ")");
  cerca(m.x0, 3.2, 0.3, "x0 recuperado (κt " + kt + ")");
  cerca(R.central.inc.rms, sg, 0.25 * sg, "RMS ≈ ruido (κt " + kt + ")");
});
// quiebre de pendiente
(function () {
  var x = rango(-60, 60, 0.5), c = tan(33), r = A.rng(5);
  var z = Array.from(D.perfil(x, { z0: 50, b: 0.06, x0: 0, c: c, quiebre: -0.03, eventos: [{ a: 2, kt: 15 }] }), function (v) { return v + 0.03 * A.normal(r); });
  var R = A.ajustarPerfil(x, z, { angulos: [33], quiebre: true }), m = R.central.ajuste.mejor;
  rel(m.kt, 15, 0.1, "κt con quiebre de pendiente");
  cerca(m.quiebre, -0.03, 0.006, "quiebre recuperado");
  var R2 = A.ajustarPerfil(x, z, { angulos: [33] });
  ok(R2.central.inc.rms > 1.5 * R.central.inc.rms, "sin el término de quiebre el ajuste empeora (RMS " + R2.central.inc.rms.toFixed(3) + " vs " + R.central.inc.rms.toFixed(3) + ")");
})();
// ejemplos de la página
(function () {
  var g = E.generar("uno"), p = P.leer(g.texto).perfiles[0];
  var C = A.combinar([A.ajustarPerfil(p.x, p.z, { angulos: [30, 33, 36] })]);
  ok(C.percentiles.p2 < 12 && 12 < C.percentiles.p97, "ejemplo de un evento: κt = 12 dentro del 95 % (" + C.percentiles.p2.toFixed(2) + "–" + C.percentiles.p97.toFixed(2) + ")");
  g = E.generar("varios");
  var L = P.leer(g.texto);
  ok(L.perfiles.length === 3, "ejemplo de tres perfiles: se leen 3");
  C = A.combinar(L.perfiles.map(function (q) { return A.ajustarPerfil(q.x, q.z, { angulos: [33] }); }));
  ok(C.percentiles.p2 < 12 && 12 < C.percentiles.p97, "ajuste conjunto de tres perfiles: κt = 12 dentro del 95 % (" + C.percentiles.p2.toFixed(2) + "–" + C.percentiles.p97.toFixed(2) + ")");
  ok(C.porAngulo[0].chi2Min < 6, "tres perfiles de la misma edad son coherentes (χ² " + C.porAngulo[0].chi2Min.toFixed(2) + ")");
  // DEM: el suavizado suma ≈ Δ²/8 con interpolación lineal
  g = E.generar("dem"); p = P.leer(g.texto).perfiles[0];
  var R = A.ajustarPerfil(p.x, p.z, { angulos: [33], longCorr: 5 });
  var kt = R.central.ajuste.mejor.kt;
  ok(kt > 12 + 25 / 24 && Math.abs(kt - (12 + 25 / 8)) < 1.2, "DEM de 5 m: κt ajustado " + kt.toFixed(2) + " ≈ 12 + Δ²/8 = 15.1 m²");
  // dos eventos
  g = E.generar("dos"); p = P.leer(g.texto).perfiles[0];
  var R1 = A.ajustarPerfil(p.x, p.z, { angulos: [33] }), m = R1.central.ajuste.mejor;
  var T = A.ajusteDosEventos(p.x, p.z, { c: tan(33), fracciones: [0.57, 0.43], x0: m.x0, a0: m.a, b0: m.b, ktRef: m.kt });
  rel(T.mejor.kts[0], 40, 0.1, "dos eventos: κt del antiguo");
  rel(T.mejor.kts[1], 4, 0.1, "dos eventos: κt del reciente");
  ok(T.viejo.pct.p2 < 40 && 40 < T.viejo.pct.p97 && T.joven.pct.p2 < 4 && 4 < T.joven.pct.p97, "dos eventos: valores verdaderos dentro del 95 %");
  ok(T.rms < R1.central.inc.rms * 0.7, "dos eventos ajusta mejor que uno (RMS " + T.rms.toFixed(4) + " vs " + R1.central.inc.rms.toFixed(4) + ")");
})();
// modelo numérico lineal reproduce el κt analítico (el diagnóstico no lineal usa el mismo integrador)
(function () {
  var x = rango(-40, 40, 0.5), r = A.rng(3), c = tan(33);
  var z = Array.from(D.perfil(x, { z0: 100, b: 0.05, x0: 1, c: c, eventos: [{ a: 2, kt: 10 }] }), function (v) { return v + 0.03 * A.normal(r); });
  var m = A.ajustarPerfil(x, z, { angulos: [33] }).central.ajuste.mejor;
  rel(A.ajusteNoLineal(x, z, m, { ley: "lineal" }).Kt, m.kt, 0.03, "integrador numérico lineal da el mismo κt que la solución analítica");
})();

// ------------------------------------------------------------------ 6. cobertura de los intervalos
if (!rapido) {
  seccion("Cobertura de los intervalos (Monte Carlo, ~20 s)");
  var rr = A.rng(99), xs = rango(-40, 40, 0.5);
  var corr = function (n, w) { var e = [], o = [], i, j; for (i = 0; i < n + 2 * w; i++) e.push(A.normal(rr)); for (i = 0; i < n; i++) { var s = 0; for (j = 0; j <= 2 * w; j++) s += e[i + j]; o.push(s / Math.sqrt(2 * w + 1)); } return o; };
  [["blanco", 0], ["correlacionado, sin corregir", 0], ["correlacionado, con longitud de correlación", 5.5], ["correlacionado, longitud medida en los residuos", -1]].forEach(function (caso, k) {
    var in68 = 0, in95 = 0, N = 120;
    for (var i = 0; i < N; i++) {
      var zt = D.perfil(xs, { z0: 0, b: 0.05, x0: 0, c: Infinity, eventos: [{ a: 1.5, kt: 12 }] });
      var e = k === 0 ? xs.map(function () { return A.normal(rr); }) : corr(xs.length, 5);
      var z = Array.from(zt, function (v, j) { return v + 0.05 * e[j]; });
      var F = A.ajustarPerfil(xs, z, { angulos: [Infinity], longCorr: Math.max(0, caso[1]) });
      if (caso[1] < 0) {
        var mm = F.central.ajuste.mejor, zm = D.perfil(xs, { z0: mm.z0, b: mm.b, x0: mm.x0, c: mm.c, eventos: [{ a: mm.a, kt: mm.kt }] });
        F = A.ajustarPerfil(xs, z, { angulos: [Infinity], longCorr: A.longitudResiduos(xs, z.map(function (v, j) { return v - zm[j]; }), 0) });
      }
      var C = A.combinar([F]);
      var a = C.porAngulo[0].intervalo68, b = C.porAngulo[0].intervalo95;
      if (a.lo <= 12 && 12 <= a.hi) in68++; if (b.lo <= 12 && 12 <= b.hi) in95++;
    }
    console.log("   ruido " + caso[0] + ": el 68 % contiene al verdadero en " + (100 * in68 / N).toFixed(0) + " % de los casos, el 95 % en " + (100 * in95 / N).toFixed(0) + " %");
    if (k === 0) { ok(in68 / N > 0.58 && in68 / N < 0.80, "cobertura del 68 % con ruido blanco"); ok(in95 / N > 0.88, "cobertura del 95 % con ruido blanco"); }
    if (k === 1) ok(in95 / N < 0.6, "con ruido correlacionado y sin corrección el intervalo es demasiado angosto (por eso existe la opción)");
    if (k === 3) ok(in95 / N > 0.8, "cobertura del 95 % con la longitud medida en los residuos");
    if (k === 2) { ok(in68 / N > 0.5, "cobertura del 68 % con longitud de correlación"); ok(in95 / N > 0.8, "cobertura del 95 % con longitud de correlación"); }
  });
}

// ------------------------------------------------------------------ 7. edad
seccion("Conversión a edad");
(function () {
  var malla = [9.999, 10, 10.001], post = [0, 1, 0];
  var Ef = A.edades(malla, post, { modo: "fijo", valor: 2 }, { n: 2000 });
  cerca(Ef.mediana, 5, 0.01, "κt = 10 m², κ = 2 m²/ka → 5 ka");
  var El = A.edades(malla, post, { modo: "rango", min: 1, max: 4 }, { n: 200000 });
  cerca(El.mediana, 10 / 2, 0.05, "κ lognormal 1–4: mediana de la edad = κt/√(1·4)");
  cerca(El.p2, 10 / 4, 0.05, "κ lognormal: percentil 2.5 de la edad = κt/κmax");
  cerca(El.p97, 10 / 1, 0.15, "κ lognormal: percentil 97.5 de la edad = κt/κmin");
  var Es = A.edades(malla, post, { modo: "fijo", valor: 1 }, { n: 2000, sesgoDEM: 3 });
  cerca(Es.mediana, 7, 0.01, "se resta el sesgo del DEM antes de dividir");
  cerca(D.ktSesgoDEM(10, "pixel"), 100 / 24, 1e-12, "sesgo de píxel Δ²/24");
  cerca(D.ktSesgoDEM(10, "bilineal"), 100 / 8, 1e-12, "sesgo con interpolación Δ²/8");
})();
// valores publicados: coherencia de las conversiones
cerca(16 / 14.5, 1.1, 0.01, "Hanks et al. (1984): κt 16 m² / 14.5 ka = 1.1 m²/ka");
cerca(6 / 1.1, 5.45, 0.01, "Hanks et al. (1984): Drum Mountains κt 6 m² / 1.1 = 5.5 ka (su rango 3.6–5.7 ka)");
[[1200, 105], [2500, 230], [4100, 370]].forEach(function (q) { cerca(q[0] / q[1], 11, 0.5, "Hanks et al. (1984), tabla 1, acantilado de " + q[1] + " ka: κt/edad ≈ 11 m²/ka"); });
cerca(33 / 10, 3.3, 1e-12, "Avouac y Peltzer (1993): τ 33 m² / 10 ka = 3.3 m²/ka");
cerca(23.04 / 18, 1.28, 0.005, "Bonneville coherente con la fórmula exacta: 23.0 m² / 18 ka ≈ 1.28 m²/ka");
ok(K.every(function (k) { return k.texto && (k.kappa || k.id === "ninguno" || k.id === "propio"); }), "todos los valores de κ tienen texto");
ok(K[0].kappa.min === 0.64 && K[0].kappa.max === 1.92, "preset Bonneville exacto: 1.28 ± 50 %");

// ------------------------------------------------------------------ 8. lectura de perfiles
seccion("Lectura de perfiles");
(function () {
  var L = P.leer("distancia,elevacion\n0,10\n1,10.5\n2,11\n");
  ok(L.perfiles.length === 1 && L.perfiles[0].x.length === 3 && L.perfiles[0].z[2] === 11, "CSV con cabecera");
  L = P.leer("0;10,5\n1;11,25\n2;12");
  ok(L.perfiles[0].z[0] === 10.5 && L.perfiles[0].z[1] === 11.25, "punto y coma con coma decimal");
  L = P.leer("1 0 5\n1 1 6\n1 2 7\n2 0 3\n2 1 4\n2 2 5\n1 3 8\n2 3 6\n1 4 9\n2 4 7");
  ok(L.perfiles.length === 2 && L.perfiles[1].z[0] === 3, "tres columnas con número de perfil");
  L = P.leer("2,5\n0,3\n1,4\n1,6");
  ok(L.perfiles[0].x.join() === "0,1,2" && L.perfiles[0].z[1] === 5, "ordena por distancia y promedia repetidos");
  // puntos sobre una recta a 30° de azimut, 2 m entre puntos, coordenadas geográficas
  var lat0 = -0.9, lon0 = -77.8, filas = [];
  for (var k = 0; k < 20; k++) {
    var s = 2 * k, dN = s * Math.cos(Math.PI / 6), dE = s * Math.sin(Math.PI / 6);
    filas.push([(lon0 + dE / (6371008.8 * Math.cos(lat0 * Math.PI / 180)) * 180 / Math.PI).toFixed(8), (lat0 + dN / 6371008.8 * 180 / Math.PI).toFixed(8), 600 + 0.1 * k].join(","));
  }
  L = P.leer("lon,lat,elev\n" + filas.join("\n"));
  var x = L.perfiles[0].x;
  cerca(x[x.length - 1], 38, 0.01, "longitud y latitud: distancia proyectada");
  cerca(x[1] - x[0], 2, 0.001, "longitud y latitud: espaciado");
  L = P.leer("x,y,z\n0,0,1\n3,4,2\n6,8,3");
  cerca(L.perfiles[0].x[2], 10, 1e-9, "x, y, z en metros: distancia sobre la recta");
  ok(P.leer("hola\nmundo").perfiles.length === 0, "texto sin números no da perfiles");
  // nombres de perfil con texto y columnas en blanco
  L = P.leer("perfil,distancia,elevacion\nP1,0,10\nP1,1,11\nNorte 2,0,20\nNorte 2,1,22");
  ok(L.perfiles.length === 2 && L.perfiles[0].id === "P1" && L.perfiles[1].id === "Norte 2" && L.perfiles[1].z[1] === 22, "nombre de perfil con texto, con cabecera");
  L = P.leer("P1,0,10\nP1,1,11\nP2,0,20\nP2,1,22");
  ok(L.perfiles.length === 2 && L.perfiles[0].x.length === 2 && L.perfiles[1].z[0] === 20, "nombre de perfil con texto, sin cabecera: no se pierde la primera fila");
  L = P.leer("0,10,\n1,11,\n2,12,");
  ok(L.perfiles.length === 1 && L.perfiles[0].x.length === 3 && !L.avisos.length, "separador sobrante al final");
  L = P.leer("distancia;elevacion;nota\n0;10,5;\n1;11,5;roca\n2;12,5;");
  ok(L.perfiles.length === 1 && L.perfiles[0].x.length === 3 && L.perfiles[0].z[1] === 11.5, "una columna de notas no descarta filas");
  L = P.leer("distancia,elevacion\n0,10\n1,\n2,12\n3,x");
  ok(L.perfiles[0].x.length === 2 && L.avisos.length === 2 && /línea 3/.test(L.avisos[0]), "las filas sin número se omiten y se dice cuáles");
  L = P.leer("0 10\n1 11\n2 12 13\n3 13");
  ok(L.perfiles.length === 1 && L.perfiles[0].z[1] === 11, "una fila más larga no cambia las columnas");
  L = P.leer("__proto__,0,10\n__proto__,1,11");
  ok(L.perfiles.length === 1 && L.perfiles[0].x.length === 2, "un nombre raro no rompe la agrupación");
  var p = P.invertir({ id: 1, x: [0, 1, 3], z: [1, 2, 4] });
  ok(p.x.join() === "0,2,3" && p.z.join() === "4,2,1", "invertir el sentido");
})();

// Mediciones de pendiente escritas a mano
(function () {
  function m(t) { var r = P.leerMediciones(t); return r.malas.length ? "malas " + r.malas : r.datos.map(function (d) { return [d.dosA, d.th, d.b].join("|"); }).join(" "); }
  [["1.2, 8.0, 0.060", "1.2|8|0.06"], ["1,2; 8,0; 0,060", "1.2|8|0.06"], ["1,2 8,0 0,060", "1.2|8|0.06"], ["-1.2 8", "1.2|8|0"], ["# nota\n2, 12.5, 0.045 # E1", "2|12.5|0.045"]]
    .forEach(function (c) { ok(m(c[0]) === c[1], "medición «" + c[0] + "»: " + m(c[0])); });
  ["1,2, 8,0, 0,060", "1.2", "1.2; 8°x; 0", "1,2,8,0,0,06"].forEach(function (t) { ok(m(t) === "malas 1", "medición «" + t + "» se rechaza: " + m(t)); });
})();

// ------------------------------------------------------------------ dibujo del escarpe y κ
seccion("dibujo del escarpe con la forma del modelo");
(function () {
  var S = require(path.join(__dirname, "../js/paisaje.js"));
  function base(x) { return Object.assign({ w: 500, h: 330, a: 1.5, b: 0.05, c: tan(33), kt: 12, letra: 14 }, x); }
  function linea(s) { return /<path d='M([^']+)' fill='none' stroke='#1c1a3a' stroke-width='3.4'/.exec(s)[1].split(/[ML]/).filter(Boolean).map(function (q) { return q.trim().split(" ").map(Number); }); }
  // La línea dibujada es la solución de js/difusion.js, no una curva aproximada.
  [0.5, 12, 80].forEach(function (kt) {
    var r = S.escena(base({ kt: kt, ancho: 20 })), l = linea(r.svg), xs = l.map(function (q) { return q[0] / 500 * 40 - 20; }), z = D.perfil(xs, { z0: 0, b: 0.05, x0: 0, c: tan(33), eventos: [{ a: 1.5, kt: kt }] });
    var ey = (l[0][1] - l[l.length - 1][1]) / (z[z.length - 1] - z[0]), peor = 0;
    l.forEach(function (q, i) { peor = Math.max(peor, Math.abs((l[0][1] - q[1]) / ey - (z[i] - z[0]))); });
    ok(peor < 0.02, "la línea dibujada con κt " + kt + " se aparta " + peor + " m del modelo");
    rel(r.exageracion, ey / (500 / 40), 0.01, "exageración vertical declarada");
  });
  var svg = S.escena(base({ original: true, salto: "3 m", angulo: "17°", lugar: "humedo" })).svg;
  ok(!/NaN|undefined|Infinity/.test(svg) && svg.indexOf("3 m") > 0 && svg.indexOf("17°") > 0, "escena completa sin valores rotos");
  [{ c: Infinity }, { a: -1.5 }, { b: 0 }, { b: -0.1 }, { kt: 1e-6 }, { kt: 5000 }, { a: 15, kt: 3 }].forEach(function (x) { ok(!/NaN|undefined|Infinity/.test(S.escena(base(Object.assign({ original: true, salto: "x", angulo: "y" }, x))).svg), "escena con " + JSON.stringify(x)); });
  var p = P.leer(E.generar("uno").texto).perfiles[0], m = A.ajustarPerfil(p.x, p.z, { angulos: [33] }).central.ajuste.mejor;
  svg = S.escena({ w: 500, h: 330, a: m.a, letra: 14, datos: { x: p.x, z: p.z }, original: true, par: { z0: m.z0, b: m.b, x0: m.x0, c: m.c, eventos: [{ a: m.a, kt: m.kt }] } }).svg;
  ok((svg.match(/<circle/g) || []).length > 15 && !/NaN/.test(svg), "escena con un perfil medido");
  ok(K.every(function (k) { return k.id === "ninguno" || k.id === "propio" ? k.kappa === null : k.kappa.modo === "normal" ? k.kappa.media > 0 && k.kappa.sd > 0 : k.kappa.min > 0 && k.kappa.max > k.kappa.min; }), "κ de referencia: «ninguno» y «propio» no preseleccionan un valor");
})();

seccion("Regresiones de lectura, ajuste e intervalos");
(function () {
  var p = P.leer("distancia\tcota\tnota\n0\t10\t\n\t1\t2\n1\t0x10\t\n2\t13\t");
  ok(p.perfiles[0].z.join() === "10,13" && p.avisos.length === 2, "no desplaza celdas ni lee cotas hexadecimales");
  ok(P.leer("perfil;distancia;cota\n01;0;10\n1;0;20").perfiles.length === 2, "los identificadores son texto");
  ok(!P.leer("distancia;cota (cm)\n0;100\n1;200").perfiles.length, "rechaza unidades que no sean metros");
  ok(!P.leer("distancia,cota\n0,10,5\n1,11,5").perfiles.length, "no recorta decimales sin avisar");
  ok(!P.leer("lon,lat,z\n0,95,2").perfiles.length, "no proyecta latitudes imposibles");
  ok(P.leer("0;1.200\n1;1.300").avisos.length > 0, "avisa de posibles miles");
  ok(P.leerMediciones("\t1\t2\n1.200,5\n0;10\n2;190").malas.length === 4, "pendientes sin salto, fuera de dominio y cifras ambiguas");
  cerca(P.leerMediciones("1,5e-2 3").datos[0].dosA, 0.015, 1e-12, "exponente con coma decimal");
  rel(D.ktDesdePendiente(1, 0.1, 0.6, 0.10001), 1e10 / Math.PI, 1e-7, "la inversión no satura en 10⁸");
  var x = rango(-40, 40, 1), rechazo = false;
  try { A.ajustarPerfil(x, x.map(function () { return 0; })); } catch (e) { rechazo = /salto/.test(e.message); }
  ok(rechazo, "sin relieve no hay edad");
  var z = x.map(function (v, i) { return 0.05 * v + 1.5 * D.erf(v / Math.sqrt(48)) + 0.001 * Math.sin(i * 1.53); });
  var r = A.ajustarPerfil(x, z, { angulos: [Infinity] }), iv = A.combinar([r]).porAngulo[0].intervalo95;
  ok(iv.lo < r.central.ajuste.mejor.kt && iv.hi > r.central.ajuste.mejor.kt && iv.hi - iv.lo < 0.05, "un intervalo estrecho contiene el mínimo refinado");
  var xs = rango(-40, 40, 0.5);
  var zs = Array.from(D.perfil(xs, { b: 0.04, z0: 0, c: Infinity, x0: 0, eventos: [{ a: 1, kt: 40 }, { a: 0.75, kt: 4 }] }));
  var dos = A.ajusteDosEventos(xs, zs, { c: Infinity, fracciones: [4 / 7, 3 / 7], x0: 0.2, a0: 1.75, b0: 0.04, ktRef: 12 });
  [dos.viejo, dos.joven].forEach(function (e) {
    cerca(e.post.reduce(function (s, w) { return s + w; }, 0), 1, 1e-8, "marginal de dos eventos normalizada");
  });
})();

seccion("Línea de costa Bonneville en Honeyville (Hylland, 2007, tablas 1 y 4)");
(function () {
  // Salto (m), pendiente máxima y lejana (°). Publicado: κ = 4.5 ± 0.3 m²/ka con 16.8 ka y cara inicial de 35°.
  var k = [[17.0, 32, 13], [15.8, 30, 10.5]].map(function (q) { return D.ktDesdePendiente(q[0] / 2, tan(q[2]), tan(35), tan(q[1])) / 16.8; });
  cerca(k[0], 4.96, 0.01, "HVL-6"); cerca(k[1], 5.05, 0.01, "HVL-7");
  ok(k.every(function (v) { return Math.abs(v / 4.5 - 1) < 0.13; }), "κ a menos de 13 % de lo publicado");
  var b = K.find(function (q) { return q.id === "bonneville-exacta"; });
  ok(/17 m/.test(K.avisoSalto(b, 17)) && !K.avisoSalto(b, 12) && !K.avisoSalto(K.find(function (q) { return q.id === "hotan"; }), 40) && !K.avisoSalto(null, 40), "aviso de salto fuera de la calibración");
  // κ húmedo: el rango es el de 95 % de una lognormal con la media y la dispersión de los 36 valores de Richardson et al. (2019).
  var hu = require(path.join(__dirname, "kappa_humedo.json")).sitios, ln = hu.map(function (s) { return Math.log(s.kappa_cm2_anio / 10); }), mu = ln.reduce(function (x, y) { return x + y; }, 0) / ln.length;
  var de = Math.sqrt(ln.reduce(function (x, y) { return x + (y - mu) * (y - mu); }, 0) / (ln.length - 1)), kh = K.find(function (q) { return q.id === "humedo"; });
  ok(hu.length === 36 && hu.every(function (s) { return s.aridez >= 0.65; }) && hu.filter(function (s) { return s.tecnica === 1; }).length === 4, "36 sitios húmedos, 4 de escarpes o terrazas");
  ok(Math.abs(kh.kappa.min - Math.exp(mu - 1.96 * de)) < 0.05 && Math.abs(kh.kappa.max - Math.exp(mu + 1.96 * de)) < 0.6, "rango húmedo: " + Math.exp(mu - 1.96 * de).toFixed(2) + " a " + Math.exp(mu + 1.96 * de).toFixed(1) + " m²/ka");
  ok(/laderas/.test(K.avisoLaderas(kh)) && !K.avisoLaderas(b) && !K.avisoLaderas(null) && K[0].id !== "humedo", "el κ húmedo siempre lleva aviso y no es el primero de la lista");
  ok(new Set(K.map(function (q) { return q.id; })).size === K.length && K.every(function (q) { return !q.kappa || q.kappa.modo === "normal" || q.kappa.max > q.kappa.min; }), "valores de κ con forma válida");
})();

// Nueve perfiles reales de la línea de costa Bonneville (lidar 3DEP de 1 m, Tule Valley, Utah).
(function () {
  var J = require("./bonneville.json"), R = J.perfiles.map(function (l) {
    var q = l.split("|"), h = +q[3], z = [h / 100];
    q[4].split(" ").forEach(function (d) { h += +d; z.push(h / 100); });
    return { id: q[0], x: z.map(function (_, k) { return k; }), z: z };
  });
  var o = { angulos: [30, 33, 36], longCorr: 0, eventos: 1 }, fijo = R.map(function (q) { return A.ajustarPerfil(q.x, q.z, o); });
  o.autoCorr = true; R = A.calcularTodo({ perfiles: R, opc: o }).perfiles;
  var cubre = function (L, v) { var n = 0; for (var i = 0; i < 9; i++) for (var j = i + 1; j < 9; j++) for (var k = j + 1; k < 9; k++) { var t = A.combinar([L[i], L[j], L[k]]).percentiles; if (t.p2 <= v && v <= t.p97) n++; } return n; };
  var kt = R.map(function (r) { return r.central.ajuste.mejor.kt; }), C = A.combinar(R), p = C.percentiles;
  ok(R.length === 9 && kt.every(function (v) { return v > 12 && v < 32; }), "κt de cada perfil real: " + kt.map(function (v) { return v.toFixed(1); }).join(", "));
  var b = 16 * Math.pow(0.6 / 0.5, 2);
  ok(p.p2 < b && b < p.p97 && Math.abs(p.p50 / b - 1) < 0.15, "Bonneville: κt " + p.p50.toFixed(1) + " (" + p.p2.toFixed(1) + "–" + p.p97.toFixed(1) + ") contra " + b.toFixed(1) + " de Hanks et al. (1984)");
  var media = Math.exp(kt.reduce(function (s, v) { return s + Math.log(v); }, 0) / 9), dentro = cubre(R, media);
  ok(dentro >= 77 && cubre(fijo, media) <= dentro, "tríos cuyo 95 % contiene la media de los nueve: " + dentro + " de 84");
  ok(R.every(function (r) { return r.longCorr > 10 && r.longCorr < 35; }), "longitud de correlación de los residuos reales: " + R.map(function (r) { return r.longCorr.toFixed(0); }).join(", ") + " m");
  ok(C.porAngulo[1].escala > 1.5 && A.combinar([R[0]]).porAngulo[1].escala === 1, "el intervalo se ensancha solo si los perfiles difieren");
  var g = P.leer(E.generar("bonneville").texto).perfiles;
  ok(g.length === 3 && g.every(function (q) { return q.x.length === 81; }), "ejemplo real: tres perfiles de 81 puntos");
  cerca(A.ajustarPerfil(g[0].x, g[0].z, { angulos: [33] }).central.ajuste.mejor.kt, kt[2], 2e-3, "ejemplo real: C1 igual al de las pruebas");
})();

console.log("\n" + (total - fallas) + " de " + total + " pruebas OK" + (fallas ? ", " + fallas + " fallaron" : ""));
process.exit(fallas ? 1 : 0);
