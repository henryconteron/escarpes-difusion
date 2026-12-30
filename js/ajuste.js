/* Ajuste de perfiles de escarpe con el modelo de difusión lineal, incertidumbre de κt
   por verosimilitud perfilada y conversión a edad con κ (Monte Carlo). */
(function (root) {
  "use strict";
  var D = (typeof module !== "undefined" && module.exports) ? require("./difusion.js") : root.Difusion;

  var INV_PHI = (Math.sqrt(5) - 1) / 2;

  // Mínimos cuadrados con 2 o 3 funciones base (ecuaciones normales, columnas centradas).
  function resolverLS(cols, z) {
    var m = cols.length, n = z.length, A = [], B = [], i, j, k;
    for (i = 0; i < m; i++) { A.push(new Array(m).fill(0)); B.push(0); }
    for (k = 0; k < n; k++) {
      for (i = 0; i < m; i++) {
        var ci = cols[i][k];
        B[i] += ci * z[k];
        for (j = i; j < m; j++) A[i][j] += ci * cols[j][k];
      }
    }
    for (i = 0; i < m; i++) for (j = 0; j < i; j++) A[i][j] = A[j][i];
    // eliminación gaussiana con pivoteo parcial
    for (i = 0; i < m; i++) {
      var p = i;
      for (j = i + 1; j < m; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      if (Math.abs(A[p][i]) < 1e-300) return null;
      var t = A[i]; A[i] = A[p]; A[p] = t; var tb = B[i]; B[i] = B[p]; B[p] = tb;
      for (j = i + 1; j < m; j++) {
        var f = A[j][i] / A[i][i];
        for (k = i; k < m; k++) A[j][k] -= f * A[i][k];
        B[j] -= f * B[i];
      }
    }
    var sol = new Array(m);
    for (i = m - 1; i >= 0; i--) {
      var s = B[i];
      for (k = i + 1; k < m; k++) s -= A[i][k] * sol[k];
      sol[i] = s / A[i][i];
    }
    return sol;
  }

  // Ajuste con κt, x0 y c fijos. Si hay varios eventos, 'fracciones' da la parte del
  // desplazamiento total de cada uno y 'kts' su κt (entonces kt se ignora).
  // Lineal en (z0, b, a) para un semiancho d fijo; d depende de a y b, así que se itera.
  function ajusteFijo(x, z, kt, x0, c, opc) {
    opc = opc || {};
    var n = x.length, i, k;
    var fr = opc.fracciones || [1], kts = opc.kts || [kt];
    var u = new Float64Array(n);
    for (i = 0; i < n; i++) u[i] = x[i] - x0;
    var a = opc.a0 !== undefined ? opc.a0 : 1, b = opc.b0 !== undefined ? opc.b0 : 0, z0 = 0;
    var vertical = !isFinite(c), it, sol = null, forma = null, colQ = null, m = 0;
    var uno = new Float64Array(n).fill(1);
    for (it = 0; it < 60; it++) {
      forma = new Float64Array(n);
      for (k = 0; k < fr.length; k++) {
        var d = vertical ? 0 : D.semiancho(a * fr[k], b, c);
        if (!isFinite(d)) return { ssr: Infinity, valido: false };
        // excedente lineal en a para d fijo: e = a·fr·forma
        for (i = 0; i < n; i++) forma[i] += fr[k] * D.excedente(u[i], 1, kts[k], d);
      }
      var colsLS = [uno, u, forma];
      if (opc.quiebre) {
        if (!colQ) {
          colQ = new Float64Array(n);
          var sq = 2 * Math.sqrt(Math.max.apply(null, kts));
          for (i = 0; i < n; i++) colQ[i] = D.F(u[i], sq);
        }
        colsLS.push(colQ);
      }
      sol = resolverLS(colsLS, z);
      if (!sol) return { ssr: Infinity, valido: false };
      var cambio = Math.abs(sol[2] - a) + Math.abs(sol[1] - b);
      z0 = sol[0]; b = sol[1]; a = sol[2]; m = opc.quiebre ? sol[3] : 0;
      if (vertical || cambio < 1e-7 * (Math.abs(a) + 0.01)) break;
    }
    var valido = vertical || fr.every(function (f) { return isFinite(D.semiancho(a * f, b, c)); });
    if (!valido) return { ssr: Infinity, valido: false };
    var ssr = 0, zm;
    if (opc.completo) {
      // modelo completo con los parámetros finales (d coherente con a y b)
      var p = { z0: z0, b: b, x0: x0, c: c, quiebre: m, eventos: fr.map(function (f, k) { return { a: a * f, kt: kts[k] }; }) };
      zm = D.perfil(x, p);
    } else {
      zm = new Float64Array(n);
      for (i = 0; i < n; i++) zm[i] = z0 + b * u[i] + a * forma[i] + (m ? m * colQ[i] : 0);
    }
    for (i = 0; i < n; i++) { var r = z[i] - zm[i]; ssr += r * r; }
    return { ssr: ssr, valido: true, z0: z0, b: b, a: a, quiebre: m, x0: x0, c: c, kt: kt, kts: kts.slice(), fracciones: fr.slice(), modelo: zm, iter: it + 1 };
  }

  // Búsqueda de sección áurea en [lo, hi] de f escalar.
  function aurea(f, lo, hi, iter) {
    var a = lo, b = hi, c = b - INV_PHI * (b - a), d = a + INV_PHI * (b - a), fc = f(c), fd = f(d);
    for (var k = 0; k < (iter || 40); k++) {
      if (fc < fd) { b = d; d = c; fd = fc; c = b - INV_PHI * (b - a); fc = f(c); }
      else { a = c; c = d; fc = fd; d = a + INV_PHI * (b - a); fd = f(d); }
    }
    return fc < fd ? { x: c, f: fc } : { x: d, f: fd };
  }

  // Estimación inicial de x0: punto de mayor pendiente (respecto de la tendencia lineal)
  // tras suavizar con media móvil.
  function x0Inicial(x, z) {
    var n = x.length;
    var pend = (z[n - 1] - z[0]) / (x[n - 1] - x[0]);
    var w = Math.max(1, Math.round(n / 40)), best = 0, xb = (x[0] + x[n - 1]) / 2, signo = 0;
    var zs = suavizar(z, w);
    // signo dominante del escarpe
    for (var i = w; i < n - w - 1; i++) {
      var s = (zs[i + 1] - zs[i]) / (x[i + 1] - x[i]) - pend;
      if (Math.abs(s) > Math.abs(best)) { best = s; xb = (x[i] + x[i + 1]) / 2; }
    }
    signo = best >= 0 ? 1 : -1;
    return { x0: xb, signo: signo };
  }
  function suavizar(z, w) {
    var n = z.length, out = new Float64Array(n);
    for (var i = 0; i < n; i++) {
      var s = 0, m = 0;
      for (var j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { s += z[j]; m++; }
      out[i] = s / m;
    }
    return out;
  }

  function mallaKt(x, ktMin, ktMax, n) {
    var L = x[x.length - 1] - x[0];
    ktMin = ktMin || 0.01;
    ktMax = ktMax || Math.max(1, Math.min(5e4, L * L / 16));
    n = n || 70;
    var g = [], l0 = Math.log10(ktMin), l1 = Math.log10(ktMax);
    for (var i = 0; i < n; i++) g.push(Math.pow(10, l0 + (l1 - l0) * i / (n - 1)));
    return g;
  }

  // Curva de desajuste: para cada κt, el mínimo sobre x0 (y z0, b, a, lineales).
  // Primero una malla gruesa log-espaciada; luego una malla fina alrededor del mínimo
  // (donde Δχ² aproximado < 30) para que los intervalos no dependan del paso de la malla.
  // opc: {c, malla, fracciones}
  function curvaKt(x, z, opc) {
    opc = opc || {};
    var c = opc.c === undefined ? Infinity : opc.c;
    var malla = opc.malla || mallaKt(x);
    var ini = x0Inicial(x, z);
    var L = x[x.length - 1] - x[0];
    var xmin = x[0] + 0.1 * L, xmax = x[x.length - 1] - 0.1 * L;
    var aSemilla = ini.signo * Math.max(0.05, Math.abs(z[z.length - 1] - z[0]) / 4);
    var cache = {};
    function fx0(kt, x0, sem) {
      return ajusteFijo(x, z, kt, x0, c, { a0: sem ? sem.a : aSemilla, b0: sem ? sem.b : 0, quiebre: opc.quiebre });
    }
    // 1) x0 inicial con un κt intermedio (barrido de 41 puntos)
    var ktRef = malla[Math.floor(malla.length * 0.45)], semilla = null;
    for (var k = 0; k <= 30; k++) {
      var r0 = fx0(ktRef, xmin + (xmax - xmin) * k / 30);
      if (!semilla || r0.ssr < semilla.ssr) semilla = r0;
    }
    if (!isFinite(semilla.ssr)) semilla = fx0(ktRef, ini.x0);
    var x0c = isFinite(semilla.ssr) ? semilla.x0 : ini.x0;
    var pasoX = (xmax - xmin) / 30;
    // 2) evaluación con arranque en caliente
    function evaluar(kt, x0prev, sem, iter) {
      var v = Math.max(2 * pasoX, Math.min(L / 4, 1.5 * Math.sqrt(kt) + 1));
      var lo = Math.max(xmin, x0prev - v), hi = Math.min(xmax, x0prev + v);
      var g = aurea(function (xx) { return fx0(kt, xx, sem).ssr; }, lo, hi, iter || 17);
      return fx0(kt, g.x, sem);
    }
    function barrer(ktLista, idxIni, x0ini, semIni) {
      var res = new Array(ktLista.length), x0p = x0ini, sm = semIni, j;
      for (j = idxIni; j < ktLista.length; j++) { res[j] = evaluar(ktLista[j], x0p, sm); if (isFinite(res[j].ssr)) { x0p = res[j].x0; sm = res[j]; } }
      x0p = x0ini; sm = semIni;
      for (j = idxIni - 1; j >= 0; j--) { res[j] = evaluar(ktLista[j], x0p, sm); if (isFinite(res[j].ssr)) { x0p = res[j].x0; sm = res[j]; } }
      return res;
    }
    var gruesa = barrer(malla, malla.indexOf(ktRef), x0c, semilla);
    var jm = 0, j;
    for (j = 1; j < gruesa.length; j++) if (gruesa[j].ssr < gruesa[jm].ssr) jm = j;
    // 3) malla fina: región con Δχ² aproximado < 30 (σ² aproximado con el mínimo grueso)
    var n = x.length, s2 = gruesa[jm].ssr / Math.max(1, n - NPAR);
    var esc = opc.escala || 1;
    var jlo = jm, jhi = jm;
    while (jlo > 0 && (gruesa[jlo].ssr - gruesa[jm].ssr) / s2 * esc < 30) jlo--;
    while (jhi < gruesa.length - 1 && (gruesa[jhi].ssr - gruesa[jm].ssr) / s2 * esc < 30) jhi++;
    var fina = [], nf = 50, l0 = Math.log10(malla[jlo]), l1 = Math.log10(malla[jhi]);
    for (j = 0; j < nf; j++) fina.push(Math.pow(10, l0 + (l1 - l0) * j / (nf - 1)));
    var idxF = 0;
    for (j = 1; j < nf; j++) if (Math.abs(fina[j] - malla[jm]) < Math.abs(fina[idxF] - malla[jm])) idxF = j;
    var resF = barrer(fina, idxF, gruesa[jm].x0, gruesa[jm]);
    // 4) unir (gruesa fuera de la región fina) y ordenar
    var curva = [];
    for (j = 0; j < malla.length; j++) if (j < jlo || j > jhi) curva.push(punto(malla[j], gruesa[j]));
    for (j = 0; j < nf; j++) curva.push(punto(fina[j], resF[j]));
    curva.sort(function (p, q) { return p.kt - q.kt; });
    // 5) mínimo refinado con sección áurea en log κt
    var im = 0;
    for (j = 1; j < curva.length; j++) if (curva[j].ssr < curva[im].ssr) im = j;
    var lo = Math.log10(curva[Math.max(0, im - 1)].kt), hi = Math.log10(curva[Math.min(curva.length - 1, im + 1)].kt);
    var sem = curva[im].res;
    var fino = aurea(function (lk) { return evaluar(Math.pow(10, lk), curva[im].x0, sem).ssr; }, lo, hi, 20);
    var best = evaluar(Math.pow(10, fino.x), curva[im].x0, sem);
    if (!(best.ssr <= curva[im].ssr)) best = curva[im].res;
    best = ajusteFijo(x, z, best.kt, best.x0, c, { a0: best.a, b0: best.b, completo: true, quiebre: opc.quiebre });
    // Un mínimo muy estrecho puede quedar entre nodos, incluso fuera
    // del intervalo interpolado. Muestrearlo con la escala del residuo.
    var gl = Math.max(1, n - NPAR - (opc.quiebre ? 1 : 0));
    var varianza = best.ssr / gl / esc;
    if (varianza > 0 && isFinite(varianza) && curva.filter(function (p) {
      return p.ssr - best.ssr <= 3.84 * varianza;
    }).length < 5) {
      var centro = best, radio = hi - lo, probe;
      function preciso(lk) { return evaluar(Math.pow(10, lk), centro.x0, centro, 32); }
      var opt = aurea(function (lk) { return preciso(lk).ssr; }, lo, hi, 30);
      var nuevo = preciso(opt.x);
      if (nuevo.ssr < best.ssr) best = ajusteFijo(x, z, nuevo.kt, nuevo.x0, c, { a0: nuevo.a, b0: nuevo.b, completo: true, quiebre: opc.quiebre });
      var lc = Math.log10(best.kt);
      varianza = best.ssr / gl / esc;
      for (j = 0; j < 32 && radio > 1e-12; j++) {
        probe = preciso(lc + (lc - lo > hi - lc ? -radio : radio) / 2);
        if (probe.ssr - best.ssr <= 12 * varianza) break;
        radio /= 2;
      }
      if (radio > 0 && varianza > 0) {
        var izq = Math.max(Math.log10(malla[0]), lc - radio);
        var der = Math.min(Math.log10(malla[malla.length - 1]), lc + radio);
        curva = curva.filter(function (p) { var lk = Math.log10(p.kt); return lk < izq || lk > der; });
        curva.push(punto(best.kt, best));
        for (j = 1; j <= 32; j++) {
          [izq, der].forEach(function (extremo) {
            var lk = lc + (extremo - lc) * j / 32;
            if (Math.abs(lk - lc) > 1e-14) curva.push(punto(Math.pow(10, lk), preciso(lk)));
          });
        }
        curva.sort(function (p, q) { return p.kt - q.kt; });
      }
    }
    curva.forEach(function (p) { delete p.res; });
    return { curva: curva, mejor: best, x0Inicial: ini.x0 };
  }
  function punto(kt, r) { return { kt: kt, ssr: r.ssr, x0: r.x0, a: r.a, b: r.b, z0: r.z0, res: r }; }

  // Número efectivo de datos independientes: si los puntos están más juntos que la
  // longitud de correlación del error (p. ej. el píxel de un DEM), no son independientes.
  function nEfectivo(x, longCorr) {
    var n = x.length;
    if (!(longCorr > 0)) return n;
    var L = x[n - 1] - x[0];
    return Math.max(6, Math.min(n, L / longCorr + 1));
  }

  // Longitud de correlación que muestran los propios residuos, con un proceso AR(1):
  // ℓ = paso·(1 + ρ)/(1 − ρ). El terreno real deja ondas de varios metros aunque se mida cada metro.
  // base: longitud mínima conocida (el píxel de un DEM). Si no hay correlación clara, devuelve base.
  function longitudResiduos(x, res, base) {
    var n = x.length, paso = (x[n - 1] - x[0]) / (n - 1), k = Math.max(1, Math.round((base || 0) / paso)), num = 0, den = 0;
    for (var i = 0; i < n; i++) { den += res[i] * res[i]; if (i >= k) num += res[i] * res[i - k]; }
    var rho = den > 0 ? num / den : 0;
    if (!(rho > 2 / Math.sqrt(n / k))) return base || 0;
    rho = Math.min(0.98, Math.pow(rho, 1 / k));
    return Math.max(base || 0, paso * (1 + rho) / (1 - rho));
  }
  function residuos(x, z, m, eventos) {
    var zm = D.perfil(x, { z0: m.z0, b: m.b, x0: m.x0, c: m.c, quiebre: m.quiebre, eventos: eventos });
    return z.map(function (v, i) { return v - zm[i]; });
  }

  // Incertidumbre por verosimilitud perfilada: σ² del residuo con el mejor ajuste,
  // Δχ²(κt) = (SSR(κt) - SSRmin)/σ² · Neff/N. Intervalos donde Δχ² ≤ 1 (68 %) y ≤ 3.84 (95 %).
  var NPAR = 5;
  function incertidumbre(ajuste, n, nEf) {
    var curva = ajuste.curva, ssrMin = ajuste.mejor.ssr;
    var sigma2 = ssrMin / Math.max(1, n - (ajuste.npar || NPAR));
    var esc = nEf / n;
    var kts = curva.map(function (p) { return p.kt; });
    var dchi = curva.map(function (p) { return isFinite(p.ssr) ? Math.max(0, (p.ssr - ssrMin) / sigma2 * esc) : Infinity; });
    return { sigma: Math.sqrt(sigma2), kts: kts, dchi: dchi, rms: Math.sqrt(ssrMin / n), nEf: nEf, n: n };
  }

  // Δχ² en un κt cualquiera, por interpolación lineal en log κt (fuera del rango: el extremo).
  function dchiEn(kts, dchi, kt) {
    var n = kts.length;
    if (kt <= kts[0]) return dchi[0];
    if (kt >= kts[n - 1]) return dchi[n - 1];
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (kts[m] <= kt) lo = m; else hi = m; }
    var f = (Math.log(kt) - Math.log(kts[lo])) / (Math.log(kts[hi]) - Math.log(kts[lo]));
    var a = dchi[lo], b = dchi[hi];
    if (!isFinite(a) || !isFinite(b)) return Infinity;
    return a + f * (b - a);
  }

  // Intervalo de κt donde Δχ² ≤ umbral, buscando a ambos lados del mínimo.
  function intervalo(kts, dchi, umbral) {
    var jb = 0, j;
    for (j = 1; j < kts.length; j++) if (dchi[j] < dchi[jb]) jb = j;
    var lo = null, hi = null, lk = kts.map(Math.log);
    for (j = jb; j > 0; j--) if (dchi[j - 1] > umbral && dchi[j] <= umbral) { lo = Math.exp(lk[j - 1] + (umbral - dchi[j - 1]) / (dchi[j] - dchi[j - 1]) * (lk[j] - lk[j - 1])); break; }
    for (j = jb; j < kts.length - 1; j++) if (dchi[j] <= umbral && dchi[j + 1] > umbral) { hi = Math.exp(lk[j] + (umbral - dchi[j]) / (dchi[j + 1] - dchi[j]) * (lk[j + 1] - lk[j])); break; }
    return { lo: lo, hi: hi, abiertoAbajo: lo === null, abiertoArriba: hi === null, min: kts[jb] };
  }

  // Malla común de análisis (log-espaciada) que cubre la región Δχ² < 40 de todas las curvas.
  function mallaComun(incs, n) {
    var lo = Infinity, hi = -Infinity;
    incs.forEach(function (c) {
      for (var j = 0; j < c.kts.length; j++) if (c.dchi[j] < 40) { lo = Math.min(lo, c.kts[j]); hi = Math.max(hi, c.kts[j]); }
    });
    if (!isFinite(lo)) { lo = incs[0].kts[0]; hi = incs[0].kts[incs[0].kts.length - 1]; }
    if (hi <= lo) { lo /= 1.5; hi *= 1.5; }
    n = n || 400;
    var g = [], l0 = Math.log10(lo), l1 = Math.log10(hi);
    for (var j = 0; j < n; j++) g.push(Math.pow(10, l0 + (l1 - l0) * j / (n - 1)));
    return g;
  }
  function enMalla(inc, malla) { return malla.map(function (kt) { return dchiEn(inc.kts, inc.dchi, kt); }); }

  // Distribución de κt en una malla log-espaciada: exp(-Δχ²/2), previa uniforme en log κt.
  function posterior(dchi) {
    var w = dchi.map(function (d) { return isFinite(d) ? Math.exp(-d / 2) : 0; });
    var s = w.reduce(function (p, q) { return p + q; }, 0);
    return w.map(function (v) { return s > 0 ? v / s : 0; });
  }

  // Ajuste conjunto de varios perfiles con un κt común (misma edad): suma de Δχ².
  function conjunto(dchis) {
    var m = dchis[0].length, suma = new Array(m).fill(0);
    dchis.forEach(function (d) { for (var j = 0; j < m; j++) suma[j] += d[j]; });
    var min = Math.min.apply(null, suma);
    return { dchi: suma.map(function (v) { return v - min; }), chi2Min: min };
  }

  // Mezcla de distribuciones (p. ej. varios ángulos iniciales), con el mismo peso.
  function mezcla(posts) {
    var m = posts[0].length, out = new Array(m).fill(0);
    posts.forEach(function (p) { for (var j = 0; j < m; j++) out[j] += p[j] / posts.length; });
    return out;
  }

  // Generador pseudoaleatorio reproducible (mulberry32) y normal estándar (Box-Muller).
  function rng(semilla) {
    var a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(r) {
    var u = 0, v = 0;
    while (u === 0) u = r(); v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // Muestra de κt desde una distribución en malla log-espaciada uniforme.
  function muestraKt(kts, pesos, r) {
    var u = r(), acc = 0, j;
    for (j = 0; j < pesos.length; j++) { acc += pesos[j]; if (u <= acc) break; }
    j = Math.min(j, kts.length - 1);
    var paso = kts.length > 1 ? (Math.log10(kts[kts.length - 1]) - Math.log10(kts[0])) / (kts.length - 1) : 0;
    return Math.pow(10, Math.log10(kts[j]) + (r() - 0.5) * paso);
  }

  // κ: {modo:"rango", min, max} = intervalo de 95 % de una lognormal;
  //    {modo:"normal", media, sd} = normal truncada en κ > 0; {modo:"fijo", valor}.
  function muestraKappa(k, r) {
    if (k.modo === "normal") {
      for (var t = 0; t < 1000; t++) { var v = k.media + k.sd * normal(r); if (v > 0) return v; }
      return k.media;
    }
    if (k.modo === "fijo") return k.valor;
    var mu = (Math.log(k.min) + Math.log(k.max)) / 2, s = (Math.log(k.max) - Math.log(k.min)) / (2 * 1.959964);
    return Math.exp(mu + s * normal(r));
  }

  function percentil(ord, p) {
    if (!ord.length) return NaN;
    var h = (ord.length - 1) * p, i = Math.floor(h), f = h - i;
    return i + 1 < ord.length ? ord[i] * (1 - f) + ord[i + 1] * f : ord[i];
  }

  // Edad t = (κt - κt_DEM) / κ en ka, por Monte Carlo.
  function edades(kts, pesos, kappa, opc) {
    opc = opc || {};
    var r = rng(opc.semilla || 12345), n = opc.n || 20000, sesgo = opc.sesgoDEM || 0;
    var out = [], ktm = [], negativos = 0;
    for (var i = 0; i < n; i++) {
      var kt = muestraKt(kts, pesos, r) - sesgo;
      if (kt <= 0) { negativos++; kt = 0; }
      var kp = muestraKappa(kappa, r);
      out.push(kt / kp); ktm.push(kt);
    }
    out.sort(function (p, q) { return p - q; }); ktm.sort(function (p, q) { return p - q; });
    return {
      muestras: out,
      mediana: percentil(out, 0.5), p16: percentil(out, 0.16), p84: percentil(out, 0.84),
      p2: percentil(out, 0.025), p97: percentil(out, 0.975),
      kt: { mediana: percentil(ktm, 0.5), p16: percentil(ktm, 0.16), p84: percentil(ktm, 0.84), p2: percentil(ktm, 0.025), p97: percentil(ktm, 0.975) },
      fraccionCero: negativos / n
    };
  }

  // Ajuste completo de un perfil con uno o varios ángulos iniciales.
  // opc: {angulos: [grados | Infinity], longCorr}
  function ajustarPerfil(x, z, opc) {
    opc = opc || {};
    var pendiente = (z[z.length - 1] - z[0]) / (x[x.length - 1] - x[0]);
    if (z.every(function (v, i) {
      return Math.abs(v - z[0] - pendiente * (x[i] - x[0])) <= 16 * Number.EPSILON * Math.max(1, Math.abs(z[0]), Math.abs(v));
    })) throw new Error("Perfil plano o recto, sin salto distinguible. No se puede estimar κt.");
    var angulos = opc.angulos && opc.angulos.length ? opc.angulos : [Infinity];
    var nEf = nEfectivo(x, opc.longCorr);
    var porAngulo = angulos.map(function (ang) {
      var c = isFinite(ang) ? Math.tan(ang * Math.PI / 180) : Infinity;
      var aj = curvaKt(x, z, { c: c, malla: opc.malla, escala: nEf / x.length, quiebre: opc.quiebre });
      if (!(aj.mejor.ssr > 0 && isFinite(aj.mejor.ssr))) throw new Error("No se pudo estimar el error del ajuste. Revisa el perfil y el ángulo inicial.");
      aj.npar = NPAR + (opc.quiebre ? 1 : 0);
      var inc = incertidumbre(aj, x.length, nEf);
      return { angulo: ang, c: c, ajuste: aj, inc: inc };
    });
    var central = porAngulo[Math.floor((porAngulo.length - 1) / 2)];
    return { porAngulo: porAngulo, central: central, nEf: nEf };
  }

  // Combina perfiles y ángulos: para cada ángulo, Δχ² conjunto de los perfiles (κt común);
  // luego mezcla de las distribuciones de cada ángulo. 'resultados' = salidas de ajustarPerfil.
  function combinar(resultados) {
    var incs = [];
    resultados.forEach(function (r) { r.porAngulo.forEach(function (p) { incs.push(p.inc); }); });
    var malla = mallaComun(incs);
    var nAng = resultados[0].porAngulo.length, posts = [], porAng = [];
    for (var k = 0; k < nAng; k++) {
      var dchis = resultados.map(function (r) { return enMalla(r.porAngulo[k].inc, malla); });
      var cj = conjunto(dchis);
      if (!isFinite(cj.chi2Min)) throw new Error("No hay un intervalo de κt válido para todos los perfiles.");
      // Si los perfiles difieren entre sí más que su error, el intervalo se ensancha por el
      // cociente de Birge, S = √(χ²/(n − 1)), como hace el Particle Data Group. Nunca se estrecha.
      var gl = resultados.length - 1, s2 = gl > 0 ? Math.max(1, cj.chi2Min / gl) : 1;
      var dchi = s2 > 1 ? cj.dchi.map(function (v) { return v / s2; }) : cj.dchi;
      porAng.push({ angulo: resultados[0].porAngulo[k].angulo, dchi: dchi, chi2Min: cj.chi2Min, escala: Math.sqrt(s2), intervalo68: intervalo(malla, dchi, 1), intervalo95: intervalo(malla, dchi, 3.84) });
      posts.push(posterior(dchi));
    }
    var post = mezcla(posts);
    return { malla: malla, porAngulo: porAng, post: post, percentiles: percentilesMalla(malla, post) };
  }

  // Percentiles de una distribución en malla log-espaciada uniforme.
  function percentilesMalla(kts, pesos) {
    var acc = 0, cdf = pesos.map(function (w) { acc += w; return acc; });
    if (!isFinite(acc) || Math.abs(acc - 1) > 1e-6) throw new Error("La distribución de κt no se pudo normalizar.");
    var paso = kts.length > 1 ? (Math.log10(kts[kts.length - 1]) - Math.log10(kts[0])) / (kts.length - 1) : 0;
    function q(p) {
      for (var j = 0; j < cdf.length; j++) if (cdf[j] >= p) {
        var prev = j ? cdf[j - 1] : 0, f = (p - prev) / Math.max(1e-300, cdf[j] - prev);
        return Math.pow(10, Math.log10(kts[j]) - paso / 2 + f * paso);
      }
      return kts[kts.length - 1];
    }
    return { p2: q(0.025), p16: q(0.16), p50: q(0.5), p84: q(0.84), p97: q(0.975), masaBorde: (pesos[0] || 0) + (pesos[pesos.length - 1] || 0) };
  }

  // Dos eventos con fracciones fijas del desplazamiento (viejo, joven): malla 2D en
  // (κt viejo, κt joven) con κt joven < κt viejo. En cada nodo se ajustan z0, b y a
  // (lineales); x0 queda fijo en el del ajuste de un evento, y al final se reajusta en el
  // mejor nodo. Dos pasadas: malla gruesa amplia y malla fina donde Δχ² < 30.
  // Devuelve distribuciones marginales de cada κt (previa uniforme en log κt).
  function ajusteDosEventos(x, z, opc) {
    var c = opc.c === undefined ? Infinity : opc.c;
    var fr = opc.fracciones, x0 = opc.x0, n = x.length;
    var nEf = opc.nEf || n, ktRef = opc.ktRef || 10;
    function ssr(k1, k2) {
      if (k2 >= k1) return Infinity;
      return ajusteFijo(x, z, 0, x0, c, { fracciones: fr, kts: [k1, k2], a0: opc.a0, b0: opc.b0, quiebre: opc.quiebre }).ssr;
    }
    function malla(lo, hi, m) { var g = []; for (var i = 0; i < m; i++) g.push(Math.pow(10, Math.log10(lo) + (Math.log10(hi) - Math.log10(lo)) * i / (m - 1))); return g; }
    function tabla(g1, g2) {
      var t = [], best = { s: Infinity };
      for (var i = 0; i < g1.length; i++) {
        var fila = [];
        for (var j = 0; j < g2.length; j++) { var v = ssr(g1[i], g2[j]); fila.push(v); if (v < best.s) best = { s: v, i: i, j: j }; }
        t.push(fila);
      }
      return { t: t, best: best };
    }
    var g1 = malla(Math.max(0.01, ktRef / 3), ktRef * 60, 32), g2 = malla(Math.max(0.005, ktRef / 60), ktRef * 3, 32);
    var T = tabla(g1, g2), s2 = T.best.s / Math.max(1, n - 6), esc = nEf / n;
    // región fina
    var i0 = g1.length, i1 = -1, j0 = g2.length, j1 = -1;
    for (var i = 0; i < g1.length; i++) for (var j = 0; j < g2.length; j++)
      if ((T.t[i][j] - T.best.s) / s2 * esc < 30) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
    var f1 = malla(g1[Math.max(0, i0 - 1)], g1[Math.min(g1.length - 1, i1 + 1)], 44), f2 = malla(g2[Math.max(0, j0 - 1)], g2[Math.min(g2.length - 1, j1 + 1)], 44);
    var F = tabla(f1, f2);
    var mejor = ajusteFijo(x, z, 0, x0, c, { fracciones: fr, kts: [f1[F.best.i], f2[F.best.j]], a0: opc.a0, b0: opc.b0, quiebre: opc.quiebre });
    var g = aurea(function (xx) { return ajusteFijo(x, z, 0, xx, c, { fracciones: fr, kts: mejor.kts, a0: mejor.a, b0: mejor.b, quiebre: opc.quiebre }).ssr; }, x0 - 3, x0 + 3, 30);
    mejor = ajusteFijo(x, z, 0, g.x, c, { fracciones: fr, kts: mejor.kts, a0: mejor.a, b0: mejor.b, completo: true, quiebre: opc.quiebre });
    var ssrMin = Math.min(F.best.s, mejor.ssr), sigma2 = ssrMin / Math.max(1, n - 6 - (opc.quiebre ? 1 : 0));
    // marginales
    var m1 = new Array(f1.length).fill(0), m2 = new Array(f2.length).fill(0), tot = 0;
    for (i = 0; i < f1.length; i++) for (j = 0; j < f2.length; j++) {
      // La tabla se evaluó con x0 fijo. Restar su mínimo equivale a
      // cancelar un factor común antes de que todos los pesos caigan a 0.
      var d = (F.t[i][j] - F.best.s) / sigma2 * esc, w = isFinite(d) ? Math.exp(-d / 2) : 0;
      m1[i] += w; m2[j] += w; tot += w;
    }
    m1 = m1.map(function (v) { return v / tot; }); m2 = m2.map(function (v) { return v / tot; });
    return { mejor: mejor, viejo: { malla: f1, post: m1, pct: percentilesMalla(f1, m1) }, joven: { malla: f2, post: m2, pct: percentilesMalla(f2, m2) },
      rms: Math.sqrt(mejor.ssr / n), sigma: Math.sqrt(sigma2), tabla: F.t, ssrMin: ssrMin, x0: mejor.x0 };
  }

  // Diagnóstico no lineal: con la geometría del mejor ajuste lineal (a, b, x0, ángulo),
  // integra la ley de transporte pedida y busca el Kt que mejor reproduce el perfil
  // (z0 se reajusta en cada paso). Sirve para comparar formas, no para fechar: el K
  // de una ley no lineal no es el κ calibrado con difusión lineal.
  function ajusteNoLineal(x, z, mejor, opc) {
    opc = opc || {};
    var ley = opc.ley || "andrews-bucknam";
    var esp = Math.max(0.1, Math.min(0.5, (x[x.length - 1] - x[0]) / 600));
    var ktMax = Math.max(1, mejor.kt * 6);
    var margen = 4 * Math.sqrt(ktMax) + 20;
    var xs = [];
    for (var v = x[0] - margen; v <= x[x.length - 1] + margen; v += esp) xs.push(v);
    var z0 = D.perfilInicial(xs, 0, mejor.b, mejor.x0, mejor.a, mejor.c);
    var taus = [], nT = 240;
    for (var k = 0; k < nT; k++) taus.push(Math.pow(10, Math.log10(Math.max(0.01, mejor.kt / 30)) + (Math.log10(ktMax) - Math.log10(Math.max(0.01, mejor.kt / 30))) * k / (nT - 1)));
    var inst = D.integrar(z0, esp, taus, { ley: ley, Sc: opc.Sc });
    var res = inst.map(function (o) {
      // interpolar el modelo en los x de los datos y ajustar el desplazamiento vertical
      var zm = x.map(function (xx) { var f = (xx - xs[0]) / esp, i = Math.floor(f), t = f - i; return o.z[i] * (1 - t) + o.z[i + 1] * t; });
      var dz = 0;
      for (var i = 0; i < x.length; i++) dz += (z[i] - zm[i]) / x.length;
      var ssr = 0;
      for (i = 0; i < x.length; i++) { var r = z[i] - zm[i] - dz; ssr += r * r; }
      return { tau: o.tau, ssr: ssr, modelo: zm.map(function (q) { return q + dz; }) };
    });
    var b = res[0];
    res.forEach(function (r) { if (r.ssr < b.ssr) b = r; });
    return { ley: ley, Kt: b.tau, rms: Math.sqrt(b.ssr / x.length), modelo: b.modelo, curva: res.map(function (r) { return { tau: r.tau, rms: Math.sqrt(r.ssr / x.length) }; }) };
  }

  // Todo el cálculo de la página: cada perfil con cada ángulo, diagnóstico no lineal,
  // dos eventos si se pide, y la combinación de perfiles. datos = {perfiles:[{x,z}], opc}.
  function calcularTodo(datos, avisar) {
    avisar = avisar || function () {};
    var o = datos.opc, res = [], i;
    var tareas = datos.perfiles.length * o.angulos.length + (o.eventos === 2 ? datos.perfiles.length : 0), hechas = 0;
    for (i = 0; i < datos.perfiles.length; i++) {
      var p = datos.perfiles[i], porAng = [], k0 = Math.floor((o.angulos.length - 1) / 2), lc = o.longCorr;
      var ajustar1 = function (k) { return ajustarPerfil(p.x, p.z, { angulos: [o.angulos[k]], longCorr: lc, quiebre: o.quiebre }).porAngulo[0]; };
      porAng[k0] = ajustar1(k0);
      if (o.autoCorr) {
        var m0 = porAng[k0].ajuste.mejor;
        lc = longitudResiduos(p.x, residuos(p.x, p.z, m0, [{ a: m0.a, kt: m0.kt }]), o.longCorr);
        if (nEfectivo(p.x, lc) < nEfectivo(p.x, o.longCorr)) porAng[k0] = ajustar1(k0); else lc = o.longCorr;
      }
      hechas++; avisar(hechas / tareas);
      for (var k = 0; k < o.angulos.length; k++) if (k !== k0) {
        porAng[k] = ajustar1(k);
        hechas++; avisar(hechas / tareas);
      }
      var r = { porAngulo: porAng, central: porAng[k0], nEf: nEfectivo(p.x, lc), longCorr: lc };
      var m = r.central.ajuste.mejor;
      r.noLineal = ajusteNoLineal(p.x, p.z, m, { ley: "andrews-bucknam" });
      if (o.eventos === 2) {
        // Las ondas que deja un solo evento no son ruido aquí: la correlación se mide con los residuos de los dos.
        var fr = [1 - o.fraccion, o.fraccion], dos = function (n) { return ajusteDosEventos(p.x, p.z, { c: r.central.c, fracciones: fr, x0: m.x0, a0: m.a, b0: m.b, ktRef: m.kt, nEf: n, quiebre: o.quiebre }); };
        r.dos = dos(nEfectivo(p.x, o.longCorr));
        if (o.autoCorr) {
          var m2 = r.dos.mejor, l2 = longitudResiduos(p.x, residuos(p.x, p.z, m2, fr.map(function (f, j) { return { a: m2.a * f, kt: m2.kts[j] }; })), o.longCorr), n2 = nEfectivo(p.x, l2);
          if (n2 < nEfectivo(p.x, o.longCorr)) r.dos = dos(n2);
        }
        delete r.dos.tabla;
        hechas++; avisar(hechas / tareas);
      }
      res.push(r);
    }
    return { perfiles: res, combinado: combinar(res) };
  }

  var API = {
    resolverLS: resolverLS, ajusteFijo: ajusteFijo, aurea: aurea, x0Inicial: x0Inicial, suavizar: suavizar,
    mallaKt: mallaKt, curvaKt: curvaKt, nEfectivo: nEfectivo, longitudResiduos: longitudResiduos, incertidumbre: incertidumbre, intervalo: intervalo,
    posterior: posterior, conjunto: conjunto, mezcla: mezcla, rng: rng, normal: normal, muestraKt: muestraKt,
    muestraKappa: muestraKappa, percentil: percentil, edades: edades, ajustarPerfil: ajustarPerfil,
    percentilesMalla: percentilesMalla, ajusteDosEventos: ajusteDosEventos, NPAR: NPAR,
    dchiEn: dchiEn, mallaComun: mallaComun, enMalla: enMalla, combinar: combinar, ajusteNoLineal: ajusteNoLineal, calcularTodo: calcularTodo
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.Ajuste = API;
})(this);
