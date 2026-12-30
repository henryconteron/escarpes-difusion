/* El informe del escarpe. No calcula nada propio: ordena lo que ya dan el ajuste, la pendiente y κ.
   Solo entra lo que puso la persona, así que sale igual con un dato que con todos. */
/* global Escarpes, Paisaje, Ajuste, Difusion */
(function () {
  "use strict";
  var E = window.Escarpes, $ = E.$, esc = E.esc, sig = E.sig, A = Ajuste;
  var COLOR = { perfil: "#6fd3bf", pendiente: "#ffd24a", clima: "#9fd4ff", edad: "#ffa08c", tiempo: "#d3bdff" };
  function v(id) { return $(id).value.trim(); }
  function unir(l) { return l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l.join(""); }
  function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
  // Años con dos cifras significativas: la incertidumbre de κ no da para más.
  function anios(ka) {
    var a = ka * 1000; if (!isFinite(a)) return "—"; if (a === 0) return "0"; if (a < 1) return "menos de 1";
    var m = Math.pow(10, Math.max(0, Math.floor(Math.log10(a)) - 1));
    return String(Math.round(Math.round(a / m) * m)).replace(/\B(?=(\d{3})+$)/g, "\u202f");
  }
  function rango(e) { var a = anios(e.p16), b = anios(e.p84); return a === b ? a : a + " a " + b; }
  function kappaTexto(k) { return k.modo === "normal" ? sig(k.media) + " ± " + sig(k.sd) : sig(k.min) + " a " + sig(k.max); }
  function titulo() { return "Informe " + (v("e-nombre") || v("e-sitio") || "de escarpe"); }
  function hayDatos() { return !!v("p-texto") || E.mediciones().filas.length > 0; }
  function cabecera() {
    var f = v("e-fecha");
    function fecha(d) { return new Date(d).toLocaleDateString("es", { year: "numeric", month: "long", day: "numeric" }); }
    return [["Sitio", v("e-nombre") ? v("e-sitio") : ""], ["Coordenadas", v("e-lugar")], ["Quién midió", v("e-autor")], ["Fecha de campo", f ? fecha(f + "T12:00") : ""], ["Fecha del informe", fecha(Date.now())]].filter(function (z) { return z[1]; });
  }
  var REFS = {
    ab: "Andrews, D. J. y Bucknam, R. C. (1987). Fitting degradation of shoreline scarps by a nonlinear diffusion model. Journal of Geophysical Research, 92(B12), 12857–12867. doi:10.1029/JB092iB12p12857",
    av: "Avouac, J.-P. (1993). Analysis of scarp profiles: evaluation of errors in morphologic dating. Journal of Geophysical Research, 98(B4), 6745–6754. doi:10.1029/92JB01962",
    ap: "Avouac, J.-P. y Peltzer, G. (1993). Active tectonics in southern Xinjiang, China: analysis of terrace riser and normal fault scarp degradation along the Hotan-Qira fault system. Journal of Geophysical Research, 98(B12), 21773–21807. doi:10.1029/93JB02172",
    ba: "Bucknam, R. C. y Anderson, R. E. (1979). Estimation of fault-scarp ages from a scarp-height–slope-angle relationship. Geology, 7(1), 11. doi:10.1130/0091-7613(1979)7<11:EOFAFA>2.0.CO;2",
    ha: "Hanks, T. C. y Andrews, D. J. (1989). Effect of far-field slope on morphologic dating of scarplike landforms. Journal of Geophysical Research, 94(B1), 565–573. doi:10.1029/JB094iB01p00565",
    h84: "Hanks, T. C., Bucknam, R. C., Lajoie, K. R. y Wallace, R. E. (1984). Modification of wave-cut and faulting-controlled landforms. Journal of Geophysical Research, 89(B7), 5771–5790. doi:10.1029/JB089iB07p05771",
    ca: "Camelbeeck, T., Martin, H., Vanneste, K., Verbeeck, K. y Meghraoui, M. (2001). Morphometric analysis of active normal faulting in slow-deformation areas: examples in the Lower Rhine Embayment. Netherlands Journal of Geosciences, 80(3-4), 95–107. doi:10.1017/S0016774600023763",
    ri: "Richardson, P. W., Perron, J. T. y Schurr, N. D. (2019). Influences of climate and life on hillslope sediment transport. Geology, 47(5), 423–426. https://doi.org/10.1130/G45305.1",
    hy: "Hylland, M. D. (2007). Surficial-geologic reconnaissance and scarp profiling on the Collinston and Clarkston Mountain segments of the Wasatch fault zone, Box Elder County, Utah. Utah Geological Survey Special Study 121, 18 p.",
    ni: "Nivière, B. y Marquis, G. (2000). Evolution of terrace risers along the upper Rhine graben inferred from morphologic dating methods: evidence of climatic and tectonic forcing. Geophysical Journal International, 141(3), 577. doi:10.1046/j.1365-246x.2000.00123.x",
    mi: "Miller, D. M., Oviatt, C. G. y McGeehin, J. P. (2013). Stratigraphy and chronology of Provo shoreline deposits and lake-level implications, Late Pleistocene Lake Bonneville, eastern Great Basin, USA. Boreas. doi:10.1111/j.1502-3885.2012.00297.x",
    pe: "Pelletier, J. D. y otros (2006). Evolution of the Bonneville shoreline scarp in west-central Utah: comparison of scarp-analysis methods and implications for the diffusion model of hillslope evolution. Geomorphology, 74(1–4), 257–270. doi:10.1016/j.geomorph.2005.08.008",
    wa: "Wallace, R. E. (1977). Profiles and ages of young fault scarps, north-central Nevada. Geological Society of America Bulletin, 88, 1267–1281."
  };
  var LUGAR_TXT = { "bonneville-exacta": "un lugar seco, como el lago Bonneville en Utah, convertido a la fórmula de esta herramienta", "bonneville-h84": "un lugar seco, como el lago Bonneville en Utah, tal como se publicó", avouac93: "escarpes pequeños en zonas áridas", hotan: "un desierto, como Hotan-Qira en Xinjiang", california: "la costa mediterránea de California", "rin-alto": "un lugar templado con vegetación, como el Alto Rin", "rin-bajo": "un lugar templado húmedo, como el Bajo Rin", humedo: "36 sitios húmedos, casi todos laderas" };
  var REF_KAPPA = { "bonneville-exacta": ["h84", "mi"], "bonneville-h84": ["h84"], avouac93: ["av"], hotan: ["ap"], california: ["h84"], "rin-alto": ["ni"], "rin-bajo": ["ca"], humedo: ["ri"] };

  function reunir() {
    var U = E.ultimo(), M = E.mediciones(), k = E.preset(), kap = E.kappa(), refs = {}, sup = [], falta = [], revisar = [], ang = $("m-cara").value === "vertical";
    var R = { U: U, M: M, k: k, kap: kap, perfil: U ? E.resultado("perfil") : null, pend: M.kts.length ? E.resultado("pendiente") : null, fuente: E.fuente(), edad: E.resultado(), refs: refs, sup: sup, falta: falta, revisar: revisar };
    if (U || M.filas.length) { refs.h84 = 1; sup.push("El escarpe se suaviza por difusión lineal: la tierra baja despacio y sin deslizamientos, el material es parejo y no hay erosión ni relleno en la base."); }
    if (U) {
      refs.pe = 1;
      sup.push(ang ? "En el perfil, la cara nació vertical." : "En el perfil, la cara nació con " + v("m-ang") + "°" + (+v("m-dang") > 0 ? " ± " + v("m-dang") + "°" : "") + ", el ángulo de reposo del material suelto.");
      if (U.origen === "dem") sup.push("El perfil viene de un DEM de " + v("d-pixel") + " m. " + (R.perfil.sesgo ? "Se restan " + sig(R.perfil.sesgo) + " m² a κt por el suavizado del píxel." : "No se corrigió el suavizado del píxel."));
      if (U.opc.eventos === 2) sup.push("Se suponen dos sismos. Al último se le asigna el " + v("m-frac") + " % del salto. Los intervalos de cada evento fijan el ángulo central y la posición del centro de la malla.");
      else sup.push("Todo el salto se formó de una vez. Si hubo varios sismos, la edad queda entre la del primero y la del último.");
      if (U.perfiles.length > 1) sup.push("Los " + U.perfiles.length + " perfiles tienen la misma edad.");
      E.perfiles().avisos.forEach(function (t) { revisar.push(t); });
      E.avisos().forEach(function (t) { var d = document.createElement("div"); d.innerHTML = t; revisar.push(d.textContent); });
      if (U.opc.eventos === 2 || U.res.perfiles.some(function (r) { return r.noLineal; })) R.nl = U.res.perfiles.filter(function (r) { return r.noLineal && r.noLineal.rms < 0.8 * r.central.inc.rms; }).length;
      if (R.nl) { refs.ab = 1; revisar.push("El modelo no lineal de Andrews y Bucknam (1987) reproduce mejor la forma" + (U.perfiles.length > 1 ? " de " + plural(R.nl, "perfil", "perfiles") : "") + ": la edad lineal podría estar sesgada."); }
      if (revisar.some(function (t) { return /Wallace/.test(t); })) refs.wa = 1;
    } else if (v("p-texto")) falta.push(E.ajustando() >= 0 ? "El ajuste del perfil todavía está en marcha." : "Un perfil que se pueda ajustar. " + E.fallo());
    if (M.filas.length) {
      if (/^# Derivado del ajuste/m.test(v("s-texto"))) revisar.push("La lista contiene datos derivados del ajuste de un evento, sin corregir el DEM. No constituyen una comprobación independiente.");
      refs.ba = 1; refs.ha = 1;
      if (isNaN(M.c)) falta.push("Revisar el ángulo inicial de La pendiente.");
      else sup.push("Con la pendiente, la cara nació " + (isFinite(M.c) ? "con " + v("s-ang") + "°" : "vertical") + ". El resultado no incluye el error con que se midieron el salto y los ángulos.");
      M.filas.forEach(function (f, i) {
        var n = M.filas.length > 1 ? "Medida " + (i + 1) + ": " : "";
        if (isNaN(f.kt)) return;
        else if (f.kt === 0) revisar.push(n + "la pendiente es igual o mayor que la inicial supuesta. Es un escarpe muy joven o con cara libre, y este método no da su edad.");
        else if (!isFinite(f.kt)) revisar.push(n + "la pendiente casi no se distingue de la del terreno: κt no tiene límite.");
      });
      if (M.kts.length > 1 && M.kts[M.kts.length - 1] > 4 * M.kts[0]) revisar.push("Las medidas dan κt de " + sig(M.kts[0]) + " a " + sig(M.kts[M.kts.length - 1]) + " m²: puede que no todas sean del mismo escarpe o de la misma edad.");
    }
    if (M.malas.length) falta.push("Corregir " + (M.malas.length === 1 ? "la línea " : "las líneas ") + unir(M.malas.slice(0, 6)) + " de La pendiente.");
    if (R.perfil && !R.perfil.eventos && R.pend && !/^# Derivado del ajuste/m.test(v("s-texto")) && !!E.ejemploPerfil() === !!E.ejemploMediciones()) {
      var c = R.perfil.kt, m = R.pend.kt.mediana;
      // La pendiente no trae su error: con una medida se prueba un grado más y uno menos; con varias, lo que varían entre ellas.
      var f0 = M.filas.filter(function (f) { return isFinite(f.kt) && f.kt > 0; })[0].d, uno = M.kts.length === 1;
      var kt = function (d) { return Difusion.ktDesdePendiente(f0.dosA / 2, f0.b, M.c, Math.tan((f0.th + d) * Math.PI / 180)); }, lo = uno ? kt(1) : M.kts[0], hi = uno ? kt(-1) : M.kts[M.kts.length - 1];
      if (!isFinite(hi)) hi = Infinity;
      var txt = "La pendiente da κt = " + sig(m) + " m² (" + (uno ? "de " + sig(lo) + (hi === Infinity ? " en adelante" : " a " + sig(hi)) + " si el ángulo cambia un grado" : "de " + sig(lo) + " a " + sig(hi) + " según la medida") + ") y el perfil, de " + sig(c.p2) + " a " + sig(c.p97) + " m² con 95 %.";
      if (lo <= c.p97 && hi >= c.p2) R.cuadra = txt + " Son compatibles.";
      else revisar.push(txt + " No coinciden: confía más en el perfil completo y revisa si las medidas son del mismo escarpe.");
    }
    if (hayDatos()) {
      if (!k) falta.push("Elegir el clima (κ). Sin eso no hay edad en años.");
      else if (k.id === "ninguno") falta.push("Un κ de tu zona, por ejemplo de una terraza datada cercana con el mismo clima y material.");
      else if (!kap) falta.push("Revisar los valores de κ.");
      else if (R.edad) {
        (REF_KAPPA[k.id] || []).forEach(function (q) { refs[q] = 1; });
        if (E.avisoLaderas()) revisar.push(E.avisoLaderas());
        if (E.avisoSalto()) { revisar.push(E.avisoSalto()); refs.hy = 1; }
        sup.push(k.id === "propio" ? "κ vale " + kappaTexto(kap) + " m²/ka, puesto por ti." : "κ " + (kap.modo === "normal" ? "es " : "va de ") + kappaTexto(kap) + " m²/ka, el valor de " + LUGAR_TXT[k.id] + ", y no ha cambiado desde que se formó el escarpe.");
      }
      if (!U && !v("p-texto")) falta.push("Un perfil completo. Da una edad más firme que solo la pendiente.");
      else if (U && U.perfiles.length === 1) falta.push("Más perfiles del mismo escarpe, para ver si dan la misma edad.");
    }
    return R;
  }
  function lista(l) { return "<ul>" + l.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }
  function seccion(t, h) { return h ? "<section><h3>" + t + "</h3>" + h + "</section>" : ""; }
  function salto(U, i) { var p = E.parModelo(i); return Math.abs(2 * p.eventos.reduce(function (s, e) { return s + e.a; }, 0)); }
  function ejemplo(R) { var l = []; if (/^Perfiles reales/.test(E.ejemploPerfil()) && !E.ejemploMediciones()) return "Datos de ejemplo: el perfil es de Utah, no de tu sitio."; if (E.ejemploPerfil()) l.push("el perfil"); if (E.ejemploMediciones()) l.push("las medidas de pendiente"); return l.length ? "Datos de ejemplo: " + unir(l) + ". Incluyen datos sintéticos o derivados. No interpretar sus resultados como mediciones reales." : ""; }
  function intervalosEventos(r) {
    return r.eventos.map(function (e) {
      var k = e.kt;
      return "κt del " + (e.cual === "viejo" ? "primer" : "último") + " sismo, " + sig(k.mediana) + " m² (68 % de " + sig(k.p16) + " a " + sig(k.p84) + " m², 95 % de " + sig(k.p2) + " a " + sig(k.p97) + " m²).";
    });
  }
  function bloqueEdad(R) {
    var q = R.edad; if (!q || !q.E) return "";
    var l = q.eventos ? q.eventos.map(function (e) { return [e.cual === "viejo" ? "Primer sismo" : "Último sismo", e.E]; }).reverse() : [["Edad del escarpe", q.E]];
    return l.map(function (z) { return "<div class='inf-res'><p>" + z[0] + "<small>Valor central " + anios(z[1].mediana) + " años. Con 95 %, de " + anios(z[1].p2) + " a " + anios(z[1].p97) + " años.</small></p><p class='inf-val'><b>" + rango(z[1]) + "</b> años<small>68 % de probabilidad</small></p></div>"; }).join("");
  }

  var PAPEL = 0; // ancho fijo de los gráficos al imprimir
  function pintar() {
    var h = $("hoja"), ok = hayDatos(); ["n-pdf", "n-copiar"].forEach(function (id) { $(id).disabled = !ok; });
    if (!ok) { h.innerHTML = "<h2 class='inf-tit'>" + esc(v("e-nombre") || "Tu informe") + "</h2><p>Todavía no hay datos. Con un perfil o con dos medidas ya sale el informe.</p><p><button type='button' class='boton' data-volver>Elegir qué tienes</button></p>"; return false; }
    E.alDia();
    var R = reunir(), U = R.U, M = R.M, cif = [], q = R.edad, ej = ejemplo(R);
    var ilustrarPerfil = U && R.fuente !== "pendiente";
    if (ilustrarPerfil) { var ss = U.perfiles.map(function (_, i) { return salto(U, i); }), a = sig(Math.min.apply(null, ss)), b = sig(Math.max.apply(null, ss)); cif.push(["perfil", "Salto vertical", a === b ? a : a + " a " + b, "m"]); }
    else if (M.filas.length === 1) cif.push(["pendiente", "Salto vertical", sig(M.filas[0].d.dosA), "m"]);
    if (q && !q.eventos) cif.push([R.fuente, "Suavizado, κt", sig(q.kt.mediana), "m²"]);
    if (q && q.eventos) q.eventos.forEach(function (e) { cif.push(["perfil", e.cual === "viejo" ? "κt del primer sismo" : "κt del último sismo", sig(e.kt.mediana), "m²"]); });
    if (q && q.E) { var e0 = q.eventos ? q.eventos[1].E : q.E; cif.push(["edad", q.eventos ? "Edad del último sismo" : "Edad", rango(e0), "años"]); }
    var esc1 = null, k = R.k, lugar = LUGAR(k);
    if (ilustrarPerfil) { var p0 = E.parModelo(0), pf = U.perfiles[0]; esc1 = Paisaje.escena({ w: 900, h: 330, letra: letra(h, 900), datos: { x: pf.x, z: pf.z }, par: p0, original: true, salto: sig(salto(U, 0)) + " m", lugar: lugar, texto: "Perfil medido, forma actual y forma inicial del escarpe" }); }
    else if (M.kts.length) { var f = M.filas.filter(function (z) { return isFinite(z.kt) && z.kt > 0; })[0]; esc1 = Paisaje.escena({ w: 900, h: 330, letra: letra(h, 900), a: f.d.dosA / 2, b: f.d.b, c: M.c, kt: f.kt, original: true, salto: sig(f.d.dosA) + " m", angulo: E.f1(f.d.th, 1) + "°", lugar: lugar }); }
    h.innerHTML = "<header><p class='inf-sub'>Informe de escarpe</p><h2 class='inf-tit'>" + esc(v("e-nombre") || v("e-sitio") || "Escarpe sin nombre") + "</h2><dl class='inf-datos'>" + cabecera().map(function (z) { return "<div><dt>" + z[0] + "</dt><dd>" + esc(z[1]) + "</dd></div>"; }).join("") + "</dl></header>" +
      (ej ? "<p class='aviso'>" + ej + "</p>" : "") +
      (cif.length ? "<div class='inf-cifras'>" + cif.map(function (z) { return "<div style='--tono:" + COLOR[z[0]] + "'><span>" + z[1] + "</span><b" + (String(z[2]).length > 7 ? " class='largo'" : "") + ">" + z[2] + "<small> " + z[3] + "</small></b></div>"; }).join("") + "</div>" : "") +
      seccion("El escarpe", esc1 ? "<div class='inf-figura'>" + esc1.svg + "</div><p class='nota'>La línea discontinua es la forma que tuvo al nacer, según el modelo; la continua, la de hoy." + (ilustrarPerfil && U.perfiles.length > 1 ? " Se muestra el perfil " + esc(U.perfiles[0].id) + "." : "") + (esc1.exageracion > 1.15 || esc1.exageracion < 0.87 ? " Exageración vertical de " + sig(esc1.exageracion) + " veces." : "") + "</p>" : "") +
      seccion("Cuándo se formó", bloqueEdad(R) + (q && q.E ? "<div class='grafico-cont' id='n-edad'></div><p class='nota'>Edad = κt / κ, con κt " + (R.fuente === "perfil" ? "del perfil" : "de la pendiente") + " y " + esc(E.textoKappa(R.kap)) + ". " + (q.eventos ? "El histograma muestra el último sismo. " : "") + "La franja, si hay dispersión, es el 68 %.</p>" : "")) +
      seccion("El perfil", U ? "<div class='grafico-cont' id='n-perfil'></div><div class='tabla' tabindex='0' role='region' aria-label='Tabla, se desliza de lado'><table><thead><tr><th>Perfil</th><th class='num'>Puntos</th><th class='num'>Salto (m)</th><th class='num'>Terreno (°)</th><th class='num'>κt (m²)</th><th class='num'>68 %</th></tr></thead><tbody>" + U.perfiles.map(function (p, i) {
        var r = U.res.perfiles[i].central, iv = A.intervalo(r.inc.kts, r.inc.dchi, 1);
        return "<tr><td>" + esc(p.id) + "</td><td class='num'>" + p.x.length + "</td><td class='num'>" + sig(Math.abs(2 * r.ajuste.mejor.a)) + "</td><td class='num'>" + E.f1(E.grados(r.ajuste.mejor.b), 1) + "</td><td class='num'>" + sig(r.ajuste.mejor.kt) + "</td><td class='num'>" + (iv.abiertoAbajo ? "menos de " : sig(iv.lo) + " a ") + (iv.abiertoArriba ? "sin límite" : sig(iv.hi)) + "</td></tr>";
      }).join("") + "</tbody></table></div><p class='nota'>κt con el ángulo inicial central" + (R.perfil.sesgo ? " y sin corregir el DEM" : "") + ". " + (R.perfil.eventos ? "La tabla corresponde a un evento de referencia. " + intervalosEventos(R.perfil).join(" ") : "El ajuste del perfil" + (U.opc.angulos.length > 1 ? " combina los tres ángulos" : "") + (U.perfiles.length > 1 ? (U.opc.angulos.length > 1 ? " y" : " combina") + " todos los perfiles" : "") + " da κt de " + sig(R.perfil.kt.p2) + " a " + sig(R.perfil.kt.p97) + " m² con 95 %.") + "</p>" : "") +
      seccion("La pendiente", M.filas.length ? "<div class='tabla' tabindex='0' role='region' aria-label='Tabla, se desliza de lado'><table><thead><tr><th class='num'>Salto (m)</th><th class='num'>Más fuerte (°)</th><th class='num'>Terreno (°)</th><th class='num'>κt (m²)</th></tr></thead><tbody>" + M.filas.map(function (f) { return "<tr><td class='num'>" + sig(f.d.dosA) + "</td><td class='num'>" + E.f1(f.d.th, 1) + "</td><td class='num'>" + E.f1(E.grados(f.d.b), 1) + "</td><td class='num'>" + (isFinite(f.kt) && f.kt > 0 ? sig(f.kt) : "sin resultado") + "</td></tr>"; }).join("") + "</tbody></table></div>" + (M.kts.length > 1 ? "<p class='nota'>Mediana de κt: " + sig(M.mediana) + " m².</p>" : "") : "") +
      seccion("¿Cuadran los datos?", (R.cuadra ? "<p class='inf-bien'>" + esc(R.cuadra) + "</p>" : "") + R.revisar.map(function (t) { return "<p class='aviso'>" + esc(t) + "</p>"; }).join("")) +
      seccion("Notas", v("e-notas") ? "<p class='inf-notas'>" + esc(v("e-notas")) + "</p>" : "") +
      seccion("Qué se supuso", R.sup.length ? lista(R.sup) : "") + seccion("Qué falta", R.falta.length ? lista(R.falta) : "") +
      seccion("Referencias", "<ul class='referencias'>" + Object.keys(REFS).filter(function (z) { return R.refs[z]; }).map(function (z) { return "<li>" + esc(REFS[z]) + "</li>"; }).join("") + "</ul>") +
      "<p class='inf-pie'>Hecho con Edad de escarpes por difusión. Es una edad por la forma del terreno: depende por completo de κ y no reemplaza una datación.</p>";
    if ($("n-perfil")) E.dibujarPerfil($("n-perfil"), 0, PAPEL ? 270 : 320, PAPEL);
    if ($("n-edad")) E.histograma($("n-edad"), q.eventos ? q.eventos[1].E : q.E, 230, PAPEL);
    return true;
  }
  function letra(caja, w) { return 13 * w / Math.max(280, Math.min(860, PAPEL || caja.clientWidth - 40 || 700)) * 1.1; }
  function LUGAR(k) { return !k ? "seco" : { hotan: "desierto", california: "costa", "rin-alto": "costa", "rin-bajo": "costa", humedo: "humedo", ninguno: "humedo" }[k.id] || "seco"; }

  function comoTexto() {
    var R = reunir(), q = R.edad, l = [titulo()].concat(cabecera().map(function (z) { return z[0] + ": " + z[1]; })), ej = ejemplo(R);
    if (ej) l.push(ej);
    l.push("");
    if (R.U) R.U.perfiles.forEach(function (p, i) { l.push("Perfil " + p.id + ": salto vertical " + sig(salto(R.U, i)) + " m, κt de referencia (un evento, cara central, sin corrección) " + sig(R.U.res.perfiles[i].central.ajuste.mejor.kt) + " m²"); });
    if (R.perfil && R.perfil.eventos) l = l.concat(intervalosEventos(R.perfil));
    R.M.filas.forEach(function (f, i) { l.push("Medida " + (i + 1) + ": salto " + sig(f.d.dosA) + " m, pendiente " + E.f1(f.d.th, 1) + "°, terreno " + E.f1(E.grados(f.d.b), 1) + "°" + (isFinite(f.kt) && f.kt > 0 ? ", κt " + sig(f.kt) + " m²" : "")); });
    if (R.perfil && !R.perfil.eventos) l.push("κt del perfil: " + sig(R.perfil.kt.mediana) + " m² (95 %: " + sig(R.perfil.kt.p2) + " a " + sig(R.perfil.kt.p97) + ")");
    if (q) l.push("Fuente del resultado: " + (q.fuente === "perfil" ? "perfil" : "pendiente, κt mediano " + sig(q.kt.mediana) + " m²"));
    if (R.kap && q) l.push(E.textoKappa(R.kap));
    if (q && q.E) (q.eventos ? q.eventos.map(function (e) { return [e.cual === "viejo" ? "Edad del primer sismo" : "Edad del último sismo", e.E]; }) : [["Edad", q.E]]).forEach(function (z) { l.push(z[0] + ": " + rango(z[1]) + " años con 68 % (central " + anios(z[1].mediana) + "; 95 %: " + anios(z[1].p2) + " a " + anios(z[1].p97) + ")"); });
    [["¿CUADRAN LOS DATOS?", (R.cuadra ? [R.cuadra] : []).concat(R.revisar)], ["NOTAS", v("e-notas") ? [v("e-notas")] : []], ["QUÉ SE SUPUSO", R.sup], ["QUÉ FALTA", R.falta], ["REFERENCIAS", Object.keys(REFS).filter(function (z) { return R.refs[z]; }).map(function (z) { return REFS[z]; })]].forEach(function (s) {
      if (s[1].length) l = l.concat(["", s[0]], s[1].map(function (t) { return "- " + t; }));
    });
    return l.join("\n");
  }
  function abrir(sinPaso) { E.vista("informe", "informe", sinPaso); pintar(); }
  function repinta() { if (document.body.dataset.vista === "informe") pintar(); }
  document.addEventListener("ajuste", repinta);
  $("v-informe").addEventListener("click", function () { abrir(); });
  $("hoja").addEventListener("click", function (ev) { if (ev.target.closest("[data-volver]")) E.vista("inicio", "inicio"); });
  function imprimir() { if (!hayDatos()) return E.aviso("Todavía no hay datos para el informe."); if (document.body.dataset.vista !== "informe") abrir(); window.print(); }
  $("n-pdf").addEventListener("click", imprimir); $("x-pdf").addEventListener("click", imprimir);
  $("n-copiar").addEventListener("click", function () {
    var t = comoTexto();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { E.aviso("Informe copiado."); }, function () { window.prompt("Copia el informe:", t); });
  });
  // Cualquier impresión sale como informe, con los gráficos al ancho de la hoja.
  var antes = null;
  window.addEventListener("beforeprint", function () { if (antes !== null) return; PAPEL = 720; var ok = pintar(); PAPEL = 0; if (!ok) return; antes = document.title; document.title = titulo(); document.body.classList.add("imprime"); });
  window.addEventListener("afterprint", function () { if (antes === null) return; document.title = antes; antes = null; document.body.classList.remove("imprime"); repinta(); });
  window.Informe = { abrir: abrir, pintar: pintar, texto: comoTexto, titulo: titulo, reunir: reunir, hayDatos: hayDatos, anios: anios, rango: rango, kappaTexto: kappaTexto, plural: plural, unir: unir, salto: salto, lugar: LUGAR, COLOR: COLOR };
})();
