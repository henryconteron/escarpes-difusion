/* Interfaz de la herramienta de edad de escarpes por difusión. */
/* global Difusion, Ajuste, Perfil, KAPPA, Ejemplos, Graficos, Metodologia, Nucleo, katex */
(function () {
  "use strict";
  var D = Difusion, A = Ajuste, G = Graficos;
  var N = Nucleo, esc = N.esc, descargar = N.descargar;
  var CLAVE = "escarpes-difusion-v1";
  // El trabajador se pide con la misma huella que este archivo, para no mezclar versiones.
  var VERSION = (/[?&]v=([\w.-]+)/.exec((document.currentScript || {}).src || "") || [, "0"])[1];
  function $(id) { return document.getElementById(id); }
  function num(id) { return N.numero($(id).value); }
  function f1(v, d) { return isFinite(v) ? v.toFixed(d === undefined ? 1 : d) : "—"; }
  function sig(v) {
    if (!isFinite(v)) return "—";
    var a = Math.abs(v);
    return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toPrecision(2);
  }
  function grados(t) { return Math.atan(t) * 180 / Math.PI; }
  function avisoEstado(t) { var n = $("nota-estado"); n.textContent = t; n.classList.remove("oculta"); clearTimeout(avisoEstado.t); avisoEstado.t = setTimeout(function () { n.classList.add("oculta"); }, 4000); }

  // ------------------------------------------------------------------ vistas: inicio, ficha, informe y secciones completas
  function vista(cual, ancla, sinPaso) {
    var antes = document.body.dataset.vista, igual = antes === cual && cual !== "ficha";
    document.body.dataset.vista = cual;
    document.dispatchEvent(new CustomEvent("vista", { detail: cual }));
    if (sinPaso) return;
    var estado = compartido ? { enlace: leerEstado() } : null;
    if (igual || location.hash === "#" + ancla) history.replaceState(estado, "", "#" + ancla);
    else history.pushState(estado, "", "#" + ancla);
    window.scrollTo(0, 0);
  }
  function esPanel(id) { var e = $(id); return !!(e && e.classList.contains("panel")); }
  function abrirPanel(id, sinPaso) {
    document.querySelectorAll(".pestanas button").forEach(function (o) { var si = o.dataset.panel === id; o.classList.toggle("activa", si); o.setAttribute("aria-selected", si); if (si) { var c = o.parentElement; c.scrollLeft = o.offsetLeft - (c.clientWidth - o.offsetWidth) / 2; } });
    document.querySelectorAll(".panel").forEach(function (p) { p.classList.toggle("activo", p.id === id); });
    vista("detalle", id, sinPaso);
    if (id === "directo") dibujarDirecto();
    else if (id === "pendiente") calcularPendiente();
    else if (id === "edad") mostrarEdad();
    else if (id === "ajuste") { resumenPerfiles(); alDia(); }
    G.redibujar();
  }
  document.querySelectorAll(".pestanas button").forEach(function (b) { b.addEventListener("click", function () { abrirPanel(b.dataset.panel); }); });
  var anchoAntes = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth !== anchoAntes) { anchoAntes = window.innerWidth; G.redibujar(); } });

  // ------------------------------------------------------------------ estado
  var CAMPOS = ["p-texto", "p-xmin", "p-xmax", "m-cara", "m-ang", "m-dang", "m-eventos", "m-frac", "m-quiebre", "d-origen", "d-pixel", "d-corr", "d-lc",
    "k-preset", "k-modo", "k-1", "k-2", "s-texto", "s-cara", "s-ang", "s-b", "s-curvas", "s-hanks", "t-fuente", "f-edad", "f-2a", "f-b", "f-ang", "f-k", "f-edades", "f-nl",
    "e-nombre", "e-sitio", "e-lugar", "e-autor", "e-fecha", "e-notas"];
  function leerEstado() {
    var e = { v: 2, perfilSintetico: !!ejemploPerfil(), medidasSinteticas: ejemploMediciones() };
    CAMPOS.forEach(function (id) { var el = $(id); e[id] = el.type === "checkbox" ? el.checked : el.value; });
    return e;
  }
  function ponerEstado(e) {
    CAMPOS.forEach(function (id) { if (e[id] === undefined) return; var el = $(id); if (el.type === "checkbox") el.checked = !!e[id]; else el.value = e[id]; });
  }
  var arrancando = true, compartido = false, datosEjemplo = { perfil: false, pendiente: false };
  function guardar() {
    if (arrancando) return;
    var e = leerEstado();
    try {
      if (compartido) history.replaceState({ enlace: e }, "");
      else localStorage.setItem(CLAVE, JSON.stringify(e));
    } catch (error) { avisoEstado("No se pudieron guardar los cambios. Conserva una copia de tus datos."); }
    document.dispatchEvent(new CustomEvent("cambio"));
  }
  $("guardar-enlace").addEventListener("click", function () {
    if (!compartido || !window.confirm("¿Sustituir tus datos guardados por los del enlace?")) return;
    try { localStorage.setItem(CLAVE, JSON.stringify(leerEstado())); }
    catch (e) { return avisoEstado("No se pudieron guardar los cambios."); }
    compartido = false; history.replaceState(null, ""); $("sesion-enlace").classList.add("oculto");
  });
  $("volver-local").addEventListener("click", function () {
    history.replaceState(null, "", location.pathname); location.reload();
  });
  ["e-nombre", "e-sitio", "e-lugar", "e-autor", "e-fecha", "e-notas"].forEach(function (id) { $(id).addEventListener("input", guardar); });

  // ------------------------------------------------------------------ κ
  $("k-preset").innerHTML = "<option value=''>Elegir…</option>";
  KAPPA.forEach(function (k) { var o = document.createElement("option"); o.value = k.id; o.textContent = k.nombre; $("k-preset").appendChild(o); });
  function aplicarPreset(sinValores) {
    var k = KAPPA.filter(function (q) { return q.id === $("k-preset").value; })[0];
    $("k-texto").textContent = ""; etiquetasKappa();
    if (!k) return;
    if (!sinValores && k.id === "propio") {
      $("k-modo").value = "rango"; $("k-1").value = ""; $("k-2").value = "";
    }
    if (!sinValores && k.kappa) {
      $("k-modo").value = k.kappa.modo === "normal" ? "normal" : "rango";
      if (k.kappa.modo === "normal") { $("k-1").value = k.kappa.media; $("k-2").value = k.kappa.sd; }
      else { $("k-1").value = k.kappa.min; $("k-2").value = k.kappa.max; }
    }
    $("k-texto").innerHTML = esc(k.texto) + (k.clima ? " <i>" + esc(k.clima) + "</i>" : "") + (k.ref ? " Fuente: " + esc(k.ref) + "." : "");
    etiquetasKappa();
  }
  function etiquetasKappa() {
    var normal = $("k-modo").value === "normal";
    var hay = $("k-preset").value && $("k-preset").value !== "ninguno";
    ["c-k1", "c-k2", "c-kmodo"].forEach(function (id) { $(id).classList.toggle("oculto", !hay); });
    $("c-k1").firstChild.textContent = normal ? "κ medio " : "κ mínimo ";
    $("c-k2").firstChild.textContent = normal ? "Desviación estándar " : "κ máximo ";
  }
  function kappaActual() {
    if (!$("k-preset").value || $("k-preset").value === "ninguno") return null;
    var a = num("k-1"), b = num("k-2");
    if ($("k-modo").value === "normal") return (a > 0 && b >= 0) ? { modo: "normal", media: a, sd: b } : null;
    if (a > 0 && b > 0) return { modo: "rango", min: Math.min(a, b), max: Math.max(a, b) };
    return null;
  }
  $("k-preset").addEventListener("change", function () { aplicarPreset(false); actualizarEdades(); guardar(); });
  function comprobarPreset() {
    var p = KAPPA.find(function (q) { return q.id === $("k-preset").value; });
    if (!p || !p.kappa) return;
    var k = p.kappa, normal = k.modo === "normal";
    if ($("k-modo").value !== k.modo || num("k-1") !== (normal ? k.media : k.min) || num("k-2") !== (normal ? k.sd : k.max)) {
      $("k-preset").value = "propio"; aplicarPreset(true);
    }
  }
  function editarKappa() { comprobarPreset(); etiquetasKappa(); actualizarEdades(); guardar(); }
  $("k-modo").addEventListener("change", editarKappa);
  ["k-1", "k-2"].forEach(function (id) { $(id).addEventListener("input", editarKappa); });

  // ------------------------------------------------------------------ formulario
  function visibles() {
    var ang = $("m-cara").value === "ang";
    $("c-ang").classList.toggle("oculto", !ang); $("c-dang").classList.toggle("oculto", !ang);
    $("c-frac").classList.toggle("oculto", $("m-eventos").value !== "2");
    var dem = $("d-origen").value === "dem";
    $("c-pixel").classList.toggle("oculto", !dem); $("c-corr").classList.toggle("oculto", !dem);
    $("c-s-ang").classList.toggle("oculto", $("s-cara").value !== "ang");
    notaDatos();
  }
  function notaDatos() {
    var dem = $("d-origen").value === "dem", px = num("d-pixel");
    var sesgo = dem ? D.ktSesgoDEM(px, $("d-corr").value) : 0;
    $("d-nota").textContent = dem
      ? "Un DEM suaviza el escarpe como si fuera más viejo: suma unos " + sig(D.ktSesgoDEM(px, "pixel")) + " m² (solo el píxel) a " + sig(D.ktSesgoDEM(px, "bilineal")) + " m² (píxel más interpolación) a κt. Se restan " + sig(sesgo) + " m² antes de calcular la edad. Si la longitud de correlación queda en «auto», se usa al menos el tamaño del píxel, y más si los residuos forman ondas: los puntos que se parecen no son datos independientes."
      : "Con «auto», la longitud de correlación sale de los residuos del ajuste: si forman ondas, el intervalo se ensancha. Escribe un valor si conoces la distancia en la que los errores dejan de parecerse, o 0 para tratar cada punto como independiente.";
  }
  ["m-cara", "m-eventos", "d-origen", "d-corr", "s-cara"].forEach(function (id) { $(id).addEventListener("change", function () { visibles(); guardar(); if (id === "d-corr" || id === "d-origen") actualizarEdades(); }); });
  ["d-pixel"].forEach(function (id) { $(id).addEventListener("input", function () { notaDatos(); actualizarEdades(); guardar(); }); });
  ["m-ang", "m-dang", "m-frac", "m-quiebre", "d-lc", "p-xmin", "p-xmax"].forEach(function (id) { $(id).addEventListener("change", guardar); });

  // ------------------------------------------------------------------ perfiles
  var leido = { texto: null };
  function leerPerfiles(t) { if (leido.texto !== t) leido = { texto: t, L: Perfil.leer(t) }; return { perfiles: leido.L.perfiles.slice(), avisos: leido.L.avisos }; }
  // El perfil o las medidas de ejemplo no son del usuario: se marca en la ficha y en el informe.
  var EJEMPLOS = null;
  function ejemploPerfil() {
    if (!EJEMPLOS) EJEMPLOS = ["uno", "varios", "dos", "dem", "bonneville"].map(function (k) { return Ejemplos.generar(k); });
    var t = $("p-texto").value.trim(), x = t && EJEMPLOS.filter(function (g) { return g.texto === t; })[0];
    return x ? x.nota : t && datosEjemplo.perfil ? "Perfil modificado a partir del ejemplo." : "";
  }
  function ejemploMediciones() {
    var t = $("s-texto").value.trim();
    return !!t && (datosEjemplo.pendiente || t === EJ_MED || /^# Ejemplo sintético/m.test(t));
  }
  // Si se sustituye el bloque completo, deja de ser el ejemplo. Una edición
  // parcial o una fila transferida conserva la procedencia.
  function cambiarTexto(id, t, reemplazo) {
    var esPerfil = id === "p-texto", anterior = $(id).value;
    var ejemplo = esPerfil ? ejemploPerfil() : ejemploMediciones();
    if (ejemplo && !reemplazo) {
      var filas = new Set(anterior.split(/\r?\n/).filter(function (l) { return /\d/.test(l); }));
      reemplazo = anterior.includes("\n") && !t.split(/\r?\n/).some(function (l) { return filas.has(l); });
    }
    datosEjemplo[esPerfil ? "perfil" : "pendiente"] = !!(ejemplo && !reemplazo && t.trim());
    $(id).value = t;
  }
  ["p-texto", "s-texto"].forEach(function (id) {
    var clave = id === "p-texto" ? "perfil" : "pendiente";
    $(id).addEventListener("beforeinput", function () {
      var reemplazo = this.selectionStart === 0 && this.selectionEnd === this.value.length;
      datosEjemplo[clave] = !reemplazo && !!(id === "p-texto" ? ejemploPerfil() : ejemploMediciones());
    });
    $(id).addEventListener("input", function () {
      if (!this.value.trim()) datosEjemplo[clave] = false;
    });
  });
  function perfilesActuales() {
    var L = leerPerfiles($("p-texto").value), xmin = num("p-xmin"), xmax = num("p-xmax");
    L.perfiles = L.perfiles.map(function (p) { return Perfil.recortar(p, xmin, xmax); }).filter(function (p) { return p.x.length > 0; });
    return L;
  }
  function resumenPerfiles() {
    var L = perfilesActuales(), r = $("p-resumen");
    if (!L.perfiles.length) { r.innerHTML = L.avisos.length && $("p-texto").value.trim() ? "<span class='error'>" + esc(L.avisos[L.avisos.length - 1]) + "</span>" : ""; return L; }
    var t = L.perfiles.map(function (p) {
      var largo = p.x[p.x.length - 1] - p.x[0], dz = Math.max.apply(null, p.z) - Math.min.apply(null, p.z);
      var mal = p.x.length < 12 ? " <span class='error'>(muy pocos puntos)</span>" : "";
      return "Perfil " + esc(p.id) + ": " + p.x.length + " puntos, " + sig(largo) + " m de largo, desnivel " + sig(dz) + " m, cada " + sig(Perfil.espaciado(p.x)) + " m." + mal + (p.nota ? " " + esc(p.nota) : "");
    });
    if (L.avisos.length) t.push("<span class='aviso-txt'>" + esc(L.avisos.slice(0, 3).join(" ")) + (L.avisos.length > 3 ? " (y " + (L.avisos.length - 3) + " más)" : "") + "</span>");
    r.innerHTML = t.join("<br>");
    return L;
  }
  document.addEventListener("cambio", function () {
    var viejo = !!ultimo && !vigente(); $("col-res").classList.toggle("viejo", viejo);
    if (viejo && !enCurso) $("b-progreso").textContent = "Cambiaste los datos: pulsa Ajustar para actualizar.";
  });
  $("p-texto").addEventListener("input", function () { resumenPerfiles(); guardar(); });
  ["p-xmin", "p-xmax"].forEach(function (id) { $(id).addEventListener("input", resumenPerfiles); });
  $("p-limpiar").addEventListener("click", function () { cambiarTexto("p-texto", "", true); resumenPerfiles(); guardar(); });
  $("p-archivo").addEventListener("change", function () {
    var f = this.files[0]; if (!f) return;
    if (f.size > 5e6) { avisoEstado("El archivo pasa de 5 MB: recórtalo al escarpe."); return; }
    var lector = new FileReader();
    lector.onload = function () { cambiarTexto("p-texto", lector.result, true); resumenPerfiles(); guardar(); document.dispatchEvent(new CustomEvent("archivo")); };
    lector.readAsText(f);
    this.value = "";
  });
  $("p-ejemplo").addEventListener("change", function () {
    var g = Ejemplos.generar(this.value); if (!g) return;
    if ($("p-texto").value.trim() && !window.confirm("¿Cambiar tu perfil por el ejemplo?")) { this.value = ""; return; }
    cargarEjemplo(g);
    this.value = "";
  });
  function cargarEjemplo(g) {
    datosEjemplo.perfil = true;
    $("p-texto").value = g.texto; $("p-xmin").value = ""; $("p-xmax").value = "";
    $("d-origen").value = g.origen;
    if (g.pixel) { $("d-pixel").value = g.pixel; $("d-corr").value = "bilineal"; }
    $("d-lc").value = "";
    $("m-eventos").value = g.eventos === 2 ? "2" : "1";
    if (g.fraccion) $("m-frac").value = g.fraccion;
    $("m-cara").value = "ang"; $("m-ang").value = 33; $("m-dang").value = 3; $("m-quiebre").checked = false;
    visibles(); resumenPerfiles(); guardar();
    avisoEstado(g.nota);
    ajustar();
  }

  // ------------------------------------------------------------------ ajuste (trabajador)
  var trabajador = null, idTrabajo = 0, ultimo = null, enCurso = null, progreso = 0, falloAjuste = "";
  try { trabajador = new Worker("js/trabajador.js?v=" + VERSION); } catch (e) { trabajador = null; }
  if (trabajador) trabajador.onerror = function () { trabajador = null; if (enCurso) ajustar(); };

  // Huella de todo lo que entra al ajuste: dice si el resultado corresponde a los datos de ahora.
  function huella() { return JSON.stringify(["p-texto", "p-xmin", "p-xmax", "m-cara", "m-ang", "m-dang", "m-eventos", "m-frac", "m-quiebre", "d-origen", "d-lc"].map(function (id) { return $(id).type === "checkbox" ? $(id).checked : $(id).value; }).concat($("d-origen").value === "dem" && !(num("d-lc") >= 0) ? [num("d-pixel")] : [])); }
  function vigente() { return !!ultimo && ultimo.huella === huella() && ($("d-origen").value !== "dem" || num("d-pixel") > 0); }
  // Ajusta si hace falta y no hay ya un ajuste de estos mismos datos en marcha.
  function alDia() { if ($("p-texto").value.trim() && !vigente() && enCurso !== huella()) ajustar(); }

  function opcionesAjuste(perfiles) {
    var ang = num("m-ang"), dang = num("m-dang");
    var angulos = $("m-cara").value === "vertical" ? [Infinity] : (dang > 0 ? [ang - dang, ang, ang + dang] : [ang]);
    var lc = num("d-lc");
    if (!(lc >= 0)) lc = $("d-origen").value === "dem" ? num("d-pixel") : 0;
    return { angulos: angulos, longCorr: lc, autoCorr: !(num("d-lc") >= 0), quiebre: $("m-quiebre").checked, eventos: +$("m-eventos").value, fraccion: num("m-frac") / 100 };
  }
  function validar(L, o) {
    var e = [];
    if (!L.perfiles.length) e.push("No hay perfiles para ajustar.");
    L.perfiles.forEach(function (p) { if (p.x.length < 12) e.push("El perfil " + p.id + " tiene menos de 12 puntos."); });
    if ($("m-cara").value !== "vertical" && (!(num("m-ang") >= 15 && num("m-ang") <= 89) ||
        !(num("m-dang") >= 0 && num("m-dang") <= 15) || o.angulos.some(function (a) { return !(a >= 10 && a < 89.9); }))) {
      e.push("Revisa el ángulo inicial (15° a 89°) y su incertidumbre (0° a 15°). Los extremos deben estar entre 10° y 89°.");
    }
    if (o.eventos === 2 && !(o.fraccion >= 0.05 && o.fraccion <= 0.95)) e.push("La parte del último evento debe estar entre 5 y 95 %.");
    if (o.eventos === 2 && L.perfiles.length > 1) e.push("Dos eventos requiere un solo perfil. Ajusta cada perfil por separado o elige un evento para el ajuste conjunto.");
    if ($("d-lc").value && !(num("d-lc") >= 0)) e.push("La longitud de correlación no puede ser negativa.");
    if ($("d-origen").value === "dem" && !(num("d-pixel") > 0)) e.push("Falta el tamaño de píxel del DEM.");
    return e;
  }
  $("b-ajustar").addEventListener("click", ajustar);
  function ajustar() {
    var L = resumenPerfiles(), o = opcionesAjuste(L.perfiles), err = validar(L, o);
    falloAjuste = err.join(" ");
    if (err.length) { enCurso = null; idTrabajo++; $("b-ajustar").disabled = false; $("b-progreso").innerHTML = "<span class='error'>" + esc(falloAjuste) + "</span>"; document.dispatchEvent(new CustomEvent("ajuste")); return; }
    var h = huella(); enCurso = h; progreso = 0;
    guardar();
    var datos = { id: ++idTrabajo, perfiles: L.perfiles.map(function (p) { return { x: p.x, z: p.z }; }), opc: o };
    $("b-ajustar").disabled = true; $("b-progreso").textContent = "Ajustando…";
    var listo = function (res) {
      if (datos.id !== idTrabajo) return;
      $("b-ajustar").disabled = false; $("b-progreso").textContent = "";
      enCurso = null;
      if (h !== huella()) {
        $("b-progreso").textContent = "Cambiaste los datos. Pulsa Ajustar para actualizar.";
        document.dispatchEvent(new CustomEvent("ajuste")); return;
      }
      ultimo = { res: res, perfiles: L.perfiles, opc: o, origen: $("d-origen").value, huella: h };
      mostrarResultados();
      document.dispatchEvent(new CustomEvent("ajuste"));
    }, mal = function (t) {
      enCurso = null; falloAjuste = "No se pudo ajustar: " + t;
      $("b-ajustar").disabled = false; $("b-progreso").innerHTML = "<span class='error'>" + esc(falloAjuste) + "</span>";
      document.dispatchEvent(new CustomEvent("ajuste"));
    };
    if (trabajador) {
      trabajador.onmessage = function (ev) {
        if (ev.data.id !== idTrabajo) return;
        if (ev.data.progreso !== undefined) { progreso = ev.data.progreso; $("b-progreso").textContent = "Ajustando… " + Math.round(progreso * 100) + " %"; document.dispatchEvent(new CustomEvent("progreso")); return; }
        if (ev.data.error) return mal(ev.data.error);
        listo(ev.data.resultado);
      };
      trabajador.postMessage(datos);
    } else {
      setTimeout(function () {
        try { listo(A.calcularTodo(datos)); }
        catch (e) { mal(e.message); }
      }, 30);
    }
  }

  // ------------------------------------------------------------------ resultados
  function sesgoActual() { return ultimo && ultimo.origen === "dem" ? D.ktSesgoDEM(num("d-pixel"), $("d-corr").value) : 0; }

  function mostrarResultados() {
    if (!ultimo) return;
    $("r-vacio").classList.add("oculto"); $("r-contenido").classList.remove("oculto");
    $("col-res").classList.add("con-res");
    var sel = $("r-ver"); sel.innerHTML = "";
    ultimo.perfiles.forEach(function (p, i) { var o = document.createElement("option"); o.value = i; o.textContent = "Perfil " + p.id; sel.appendChild(o); });
    $("c-ver").classList.toggle("oculto", ultimo.perfiles.length < 2);
    dibujarPerfil(0);
    dibujarChi();
    tablaPerfiles();
    noLineal();
    actualizarEdades();
  }
  $("r-ver").addEventListener("change", function () { dibujarPerfil(+this.value); });

  // Parámetros del modelo que mejor ajusta el perfil i, con uno o dos eventos.
  function parModelo(i) {
    var r = ultimo.res.perfiles[i], m = r.central.ajuste.mejor, md = r.dos && r.dos.mejor;
    return md ? { z0: md.z0, b: md.b, x0: md.x0, c: md.c, quiebre: md.quiebre, eventos: [{ a: md.a * md.fracciones[0], kt: md.kts[0] }, { a: md.a * md.fracciones[1], kt: md.kts[1] }] }
      : { z0: m.z0, b: m.b, x0: m.x0, c: m.c, quiebre: m.quiebre, eventos: [{ a: m.a, kt: m.kt }] };
  }
  function graficoPerfil(cont, i, alto, ancho) {
    var p = ultimo.perfiles[i], r = ultimo.res.perfiles[i], m = r.central.ajuste.mejor, dos = r.dos, par = parModelo(i);
    var x = p.x, xs = [], v;
    for (v = x[0]; v <= x[x.length - 1] + 1e-9; v += (x[x.length - 1] - x[0]) / 600) xs.push(v);
    var series = [{ tipo: "puntos", x: x, y: p.z, clase: "s-obs", texto: "Perfil medido" }];
    var ini = JSON.parse(JSON.stringify(par)); ini.c = par.c; ini.eventos.forEach(function (e) { e.kt = 0; });
    series.push({ tipo: "linea", x: xs, y: Array.from(D.perfil(xs, ini)), clase: "s-ini discontinua", texto: "Perfil inicial del modelo" });
    series.push({ tipo: "linea", x: xs, y: Array.from(D.perfil(xs, par)), clase: "s-mod", texto: dos ? "Modelo de dos eventos" : "Mejor ajuste (κt = " + sig(m.kt) + " m²)" });
    var ex = [x[0], x[x.length - 1]];
    var zs = p.z.slice(), lo = Math.min.apply(null, zs), hi = Math.max.apply(null, zs), mg = (hi - lo) * 0.12, techo = !ancho && cont.clientWidth && cont.clientWidth < 520 ? (hi - lo) * 0.36 : mg; // sitio para la leyenda en celular
    G.grafico(cont, { titulo: "Perfil y modelo", alto: alto || 340, ancho: ancho, etqX: "Distancia (m)", etqY: "Elevación (m)", limX: ex, limY: [lo - mg, hi + techo], series: series,
      leyenda: m.a >= 0 ? "arriba-izq" : "arriba-der", lineasV: [{ x: par.x0, clase: "tenue", texto: "x₀" }] });
    return { ex: ex, alto: hi + techo - lo + mg };
  }
  function dibujarPerfil(i) {
    var p = ultimo.perfiles[i], m = ultimo.res.perfiles[i].central.ajuste.mejor, x = p.x, par = parModelo(i);
    var lim = graficoPerfil($("g-perfil"), i), ex = lim.ex;
    var zm = D.perfil(x, par), res = p.z.map(function (z, k) { return z - zm[k]; });
    var rmax = Math.max.apply(null, res.map(Math.abs)) * 1.15 || 0.01;
    G.grafico($("g-residuo"), { titulo: "Residuos", alto: 170, etqX: "Distancia (m)", etqY: "Residuo (m)", limX: ex, limY: [-rmax, rmax], leyenda: false,
      lineasH: [{ y: 0, clase: "tenue" }], series: [{ tipo: "puntos", x: x, y: res, clase: "s-obs", r: 2 }] });
    var caja = $("g-perfil").querySelector(".marco"), exag = caja ? (+caja.getAttribute("height") / (lim.alto)) / (+caja.getAttribute("width") / (ex[1] - ex[0])) : NaN;
    $("r-nota-perfil").textContent = "Exageración vertical ≈ " + sig(exag) + "×. La línea discontinua es el perfil justo después del sismo según el modelo (cara de " + (isFinite(m.c) ? f1(grados(m.c), 0) + "°" : "90°") + "), y la continua el perfil degradado que mejor ajusta.";
  }

  function dibujarChi() {
    var C = ultimo.res.combinado, k = Math.floor((C.porAngulo.length - 1) / 2), series = [];
    ultimo.res.perfiles.forEach(function (r, i) {
      if (ultimo.perfiles.length < 2) return;
      var inc = r.central.inc;
      series.push({ tipo: "linea", x: C.malla, y: A.enMalla(inc, C.malla), clase: "s-p" + (i % 6), texto: i < 6 ? "Perfil " + ultimo.perfiles[i].id : undefined });
    });
    series.push({ tipo: "linea", x: C.malla, y: C.porAngulo[k].dchi, clase: "s-conjunto", texto: ultimo.perfiles.length > 1 ? "Conjunto" : "Δχ²" });
    G.grafico($("g-chi"), { titulo: "Δχ² contra κt", alto: 300, logX: true, etqX: "κt (m²)", etqY: "Δχ²", limX: [C.malla[0], C.malla[C.malla.length - 1]], limY: [0, 12],
      lineasH: [{ y: 1, clase: "tenue", texto: "68 %" }, { y: 3.84, clase: "tenue", texto: "95 %" }], series: series, leyenda: "arriba-der" });
  }

  function intervaloTxt(iv) {
    return (iv.abiertoAbajo ? "< " : sig(iv.lo) + "–") + (iv.abiertoArriba ? "sin límite" : sig(iv.hi));
  }

  // κt del ajuste sin y con la corrección del DEM. κ = 1 no cambia κt: solo aprovecha el mismo muestreo.
  var memoEdad = {};
  function edadesDe(clave, malla, post, kap, sesgo, semilla) {
    var k = JSON.stringify([clave, kap, sesgo, semilla]);
    if (memoEdad[clave] && memoEdad[clave].k === k && memoEdad[clave].post === post) return memoEdad[clave].E;
    var E = A.edades(malla, post, kap, { sesgoDEM: sesgo, n: 30000, semilla: semilla });
    memoEdad[clave] = { k: k, post: post, E: E }; return E;
  }
  var UNO = { modo: "fijo", valor: 1 };
  function dosEventos() { return ultimo.opc.eventos === 2 && ultimo.res.perfiles.length === 1 ? ultimo.res.perfiles[0].dos : null; }
  function medicionesActuales() {
    var ang = num("s-ang"), c = $("s-cara").value === "vertical" ? Infinity : ang >= 15 && ang <= 89 ? Math.tan(ang * Math.PI / 180) : NaN;
    var leidas = Perfil.leerMediciones($("s-texto").value);
    var filas = leidas.datos.map(function (d) { return { d: d, kt: isNaN(c) ? NaN : D.ktDesdePendiente(d.dosA / 2, d.b, c, Math.tan(d.th * Math.PI / 180)) }; });
    var kts = filas.map(function (r) { return r.kt; }).filter(function (v) { return isFinite(v) && v > 0; }).sort(function (p, q) { return p - q; });
    return { c: c, filas: filas, malas: leidas.malas, kts: kts, mediana: kts.length ? A.percentil(kts, 0.5) : NaN };
  }
  // Fuentes de κt con datos vigentes, y la elegida.
  function fuentes() { var f = []; if (vigente()) f.push("perfil"); if (medicionesActuales().kts.length) f.push("pendiente"); return f; }
  function fuente() {
    var f = fuentes(), q = $("t-fuente").value;
    if (q) return f.indexOf(q) >= 0 ? q : "";
    // Si quedan ejemplos de otra sección, prioriza los datos de la persona.
    if ($("p-texto").value.trim() && !ejemploPerfil() && ejemploMediciones()) return vigente() ? "perfil" : "";
    if ($("s-texto").value.trim() && !ejemploMediciones() && ejemploPerfil()) return f.includes("pendiente") ? "pendiente" : "";
    return f[0] || "";
  }
  /* Salto vertical (2a, en m) del escarpe que da la edad: el del ajuste o la mediana de las medidas. */
  function saltoDe(q) {
    if (q === "pendiente") {
      var l = medicionesActuales().filas.filter(function (z) { return isFinite(z.kt); }).map(function (z) { return Math.abs(z.d.dosA); }).sort(function (x, y) { return x - y; });
      return l.length ? (l[Math.floor((l.length - 1) / 2)] + l[Math.ceil((l.length - 1) / 2)]) / 2 : NaN;
    }
    return vigente() ? Math.max.apply(null, ultimo.perfiles.map(function (_, i) { return Informe.salto(ultimo, i); })) : NaN;
  }
  function avisoSalto() {
    var q = fuente(); return q && kappaActual() ? KAPPA.avisoSalto(KAPPA.find(function (k) { return k.id === $("k-preset").value; }), saltoDe(q)) : "";
  }
  function avisoLaderas() { return kappaActual() ? KAPPA.avisoLaderas(KAPPA.find(function (k) { return k.id === $("k-preset").value; })) : ""; }
  /* Todo lo que se sabe de κt y de la edad con una fuente:
     { kt: {mediana, p2, p16, p84, p97} o solo {mediana}, E (edades en ka) o null, eventos: [viejo, joven] o null } */
  function resultado(q) {
    q = q || fuente(); if (!q) return null;
    var kap = kappaActual();
    if (q === "pendiente") {
      var M = medicionesActuales(); if (!M.kts.length) return null;
      return { fuente: q, kt: { mediana: M.mediana }, n: M.kts.length, sesgo: 0, kappa: kap, E: kap ? edadesDe("pend", [M.mediana], [1], kap, 0) : null };
    }
    if (!vigente()) return null;
    var C = ultimo.res.combinado, sesgo = sesgoActual(), dos = dosEventos();
    var r = { fuente: q, sesgo: sesgo, kappa: kap, kt: edadesDe("kt", C.malla, C.post, UNO, sesgo).kt, cero: edadesDe("kt", C.malla, C.post, UNO, sesgo).fraccionCero, E: kap ? edadesDe("perfil", C.malla, C.post, kap, sesgo) : null };
    if (dos) r.eventos = [["viejo", 7], ["joven", 8]].map(function (z) { var e = dos[z[0]]; return { cual: z[0], pct: e.pct, kt: edadesDe("kt" + z[0], e.malla, e.post, UNO, sesgo, z[1]).kt, E: kap ? edadesDe(z[0], e.malla, e.post, kap, sesgo, z[1]) : null }; });
    return r;
  }

  function actualizarEdades() {
    mostrarEdad();
    if (!vigente()) return;
    var R = resultado("perfil"), sesgo = R.sesgo, E = R.E, dos = dosEventos();
    var pc = ultimo.res.combinado.percentiles, m0 = ultimo.res.perfiles[0].central.ajuste.mejor, cif = [];
    if (dos) {
      cif.push(cifra("κt con un solo evento", sig(pc.p50) + " m²", "solo como referencia: el modelo de dos eventos reparte la degradación"));
      R.eventos.forEach(function (e) { cif.push(cifra(e.cual === "viejo" ? "Evento antiguo" : "Evento reciente", "κt " + sig(e.kt.mediana) + " m²", "68 %: " + sig(e.kt.p16) + "–" + sig(e.kt.p84) + " m²" + (sesgo ? " (corregido por el DEM)" : "") + (e.E ? ", edad 68 %: " + sig(e.E.p16) + "–" + sig(e.E.p84) + " ka" : ""), true)); });
    } else {
      var pct = sesgo ? pc : R.kt;
      cif.push(cifra("κt" + (sesgo ? " (sin corregir)" : ""), sig(sesgo ? pc.p50 : pct.mediana) + " m²", "68 %: " + sig(pct.p16) + "–" + sig(pct.p84) + ". 95 %: " + sig(pct.p2) + "–" + sig(pct.p97), true));
      if (sesgo) cif.push(cifra("κt corregido por el DEM", sig(R.kt.mediana) + " m²", "68 %: " + sig(R.kt.p16) + "–" + sig(R.kt.p84) + " (se restan " + sig(sesgo) + " m²)"));
      if (E) cif.push(cifra("Edad", sig(E.mediana) + " ka", "68 %: " + sig(E.p16) + "–" + sig(E.p84) + " ka"));
    }
    var md = dos ? dos.mejor : m0;
    cif.push(cifra("Desplazamiento 2a", sig(Math.abs(2 * md.a)) + " m", ultimo.perfiles.length > 1 ? "perfil " + ultimo.perfiles[0].id : ""));
    cif.push(cifra("Pendiente lejana", sig(md.b), md.quiebre ? "arriba " + sig(md.b + Math.sign(md.a) * md.quiebre) + ", abajo " + sig(md.b - Math.sign(md.a) * md.quiebre) : f1(grados(Math.abs(md.b)), 1) + "°"));
    var tmax = parModelo(0).eventos.reduce(function (s, e) { return s + (D.pendienteCentro(e.a, md.b, md.c, e.kt) - md.b); }, md.b);
    cif.push(cifra(md.quiebre ? "Pendiente en el centro del modelo" : "Pendiente máxima del modelo", f1(grados(Math.abs(tmax)), 1) + "°", ""));
    cif.push(cifra("RMS del ajuste", sig((dos ? dos.rms : ultimo.res.perfiles[0].central.inc.rms) * 100) + " cm", ultimo.perfiles.length > 1 ? "perfil " + ultimo.perfiles[0].id : ""));
    $("r-cifras").innerHTML = cif.join("");
    $("r-avisos").innerHTML = avisos(R.cero, sesgo).map(function (t) { return "<p class='aviso'>" + t + "</p>"; }).join("");
  }

  // Histograma de la edad: lo usan la sección La edad y el informe.
  function histograma(cont, E, alto, papel) {
    if (E.muestras[0] === E.muestras[E.muestras.length - 1]) {
      cont.graficoOpc = null;
      cont.textContent = "Edad sin dispersión en las simulaciones: " + sig(E.mediana) + " ka.";
      return;
    }
    var mu = E.muestras, hi = A.percentil(mu, 0.995), lo = 0, nb = 50, ancho = (hi - lo) / nb || 1, cuentas = new Array(nb).fill(0);
    mu.forEach(function (t) { var k = t === hi ? nb - 1 : Math.floor((t - lo) / ancho); if (k >= 0 && k < nb) cuentas[k]++; });
    var xs = cuentas.map(function (_, k) { return lo + (k + 0.5) * ancho; }), ys = cuentas.map(function (c) { return c / mu.length / ancho; });
    G.grafico(cont, { titulo: "Distribución de la edad", alto: alto || 260, ancho: papel, etqX: "Edad (ka, miles de años)", etqY: "Densidad (1/ka)", limX: [0, hi], limY: [0, Math.max.apply(null, ys) * 1.12],
      series: [{ tipo: "barras", x: xs, y: ys, ancho: ancho, clase: "s-edad" }],
      bandas: [{ x0: E.p16, x1: E.p84, clase: "banda68" }], lineasV: [{ x: E.mediana, clase: "s-mediana", texto: "mediana" }], leyenda: false });
  }
  function textoKappa(kap) { return kap.modo === "normal" ? "κ = " + sig(kap.media) + " ± " + sig(kap.sd) + " m²/ka (normal, truncada en 0)" : "κ entre " + sig(kap.min) + " y " + sig(kap.max) + " m²/ka (lognormal, ese es su intervalo de 95 %)"; }
  function mostrarEdad() {
    var R = resultado(), falta = !R ? "Falta κt: ajusta un perfil o pon el salto y la pendiente." : !$("k-preset").value ? "Elige κ en El clima." : !R.E ? $("k-preset").value === "ninguno" ? "Sin κ de tu zona no hay edad en años. κt sirve para comparar escarpes del mismo lugar y material." : "Revisa los valores de κ en El clima." : "";
    $("t-falta").textContent = falta; $("t-contenido").classList.toggle("oculto", !!falta);
    if (!R && $("t-fuente").value) $("t-falta").textContent = "Faltan datos válidos para la fuente elegida. Revísala o cambia el origen de κt.";
    if (falta) return;
    var E = R.E, cif = [];
    if (R.eventos) R.eventos.forEach(function (e) { cif.push(cifra(e.cual === "viejo" ? "Evento antiguo" : "Evento reciente", sig(e.E.mediana) + " ka", "68 %: " + sig(e.E.p16) + "–" + sig(e.E.p84) + ". 95 %: " + sig(e.E.p2) + "–" + sig(e.E.p97) + " ka", true)); });
    else cif.push(cifra("Edad", sig(E.mediana) + " ka", "68 %: " + sig(E.p16) + "–" + sig(E.p84) + ". 95 %: " + sig(E.p2) + "–" + sig(E.p97) + " ka", true));
    $("t-cifras").innerHTML = cif.join("");
    histograma($("g-edad"), R.eventos ? R.eventos[1].E : E);
    $("r-nota-edad").textContent = "Edad = (κt" + (R.sesgo ? " − " + sig(R.sesgo) + " m² del DEM" : "") + ") / κ, combinando " + (R.fuente === "pendiente" ? "κt = " + sig(R.kt.mediana) + " m² de la pendiente, sin su error de medida," : "la distribución de κt del ajuste" + (!R.eventos && ultimo.opc.angulos.length > 1 ? " (mezcla de los tres ángulos iniciales)" : "")) + " con " + textoKappa(R.kappa) + ". 30 000 combinaciones al azar (Monte Carlo); la franja, si hay dispersión, marca el intervalo de 68 %." + (R.eventos ? " Con dos eventos, el histograma muestra el evento reciente y los intervalos de ambos usan solo el ángulo central." : "") + (avisoLaderas() ? " " + avisoLaderas() : "") + (avisoSalto() ? " " + avisoSalto() : "");
    pintarEnlaces(R);
  }
  /* Enlaces a la calculadora paleosísmica, con su formato: #d= y un JSON en base64 para direcciones.
     Un salto lleva a «Un desplazamiento» (magnitud); dos eventos llevan sus edades, en años AP, a «Los sismos».
     No se envía el salto dividido por la edad: con un solo sismo eso no es una tasa de deslizamiento. */
  var CALCULADORA = "https://henryconteron.github.io/calculadora-paleosismica/";
  function enlaceCalculadora(d, panel) {
    var b = btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, d: d, p: panel }))));
    return CALCULADORA + "#d=" + b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function paraCalculadora(R) {
    var l = [], total = saltoDe(R.fuente), antes = new Date().getFullYear() - 1950;
    if (R.eventos) {
      if (total > 0) l.push([enlaceCalculadora({ "k-d": +(total * ultimo.opc.fraccion).toPrecision(3) + "" }, "campo"), "Magnitud del último sismo por su salto"]);
      if (R.eventos.every(function (e) { return e.E; })) {
        // Del más reciente al más antiguo, como rangos de 95 %.
        var edades = R.eventos.slice().reverse().map(function (e) { return Math.max(0, Math.round(e.E.p2 * 1000 - antes)) + "-" + Math.round(e.E.p97 * 1000 - antes); });
        l.push([enlaceCalculadora({ "e-edades": edades.join("\n"), "e-orden": "lista" }, "recurrencia"), "Intervalo entre los dos sismos"]);
      }
    } else if (total > 0) l.push([enlaceCalculadora({ "k-d": +total.toPrecision(3) + "" }, "campo"), "Magnitud de un sismo con este salto"]);
    return l;
  }
  function pintarEnlaces(R) {
    var l = R ? paraCalculadora(R) : [];
    $("t-llevar").innerHTML = l.length ? "<div class='acciones'>" + l.map(function (q) { return "<a class='boton suave' target='_blank' rel='noopener' href='" + esc(q[0]) + "'>" + esc(q[1]) + "</a>"; }).join("") +
      "</div><p class='nota'>Abre la calculadora paleosísmica con la separación vertical" + (R.eventos ? " o con las edades" : "") + ". Vale si el escarpe es de falla y ese salto es de un solo sismo. Allí eliges el tipo de falla.</p>" : "";
  }
  $("t-fuente").addEventListener("change", function () { mostrarEdad(); guardar(); });
  function cifra(t, v, s, dest) { return "<div class='cifra" + (dest ? " destacada" : "") + "'><span>" + esc(t) + "</span><b>" + esc(v) + "</b>" + (s ? "<small>" + esc(s) + "</small>" : "") + "</div>"; }

  function avisos(cero, sesgo) {
    var out = [], ondas = [], R = ultimo.res, C = R.combinado, k = Math.floor((C.porAngulo.length - 1) / 2);
    var iv = C.porAngulo[k].intervalo95;
    if (iv.abiertoArriba || iv.abiertoAbajo || C.percentiles.masaBorde > 0.01) out.push("El perfil no acota bien κt (el intervalo llega al borde de lo que se puede resolver). Mide un perfil más largo o con menos ruido.");
    R.perfiles.forEach(function (r, i) {
      var p = ultimo.perfiles[i], m = r.central.ajuste.mejor, s = 2 * Math.sqrt(m.kt);
      var izq = m.x0 - p.x[0], der = p.x[p.x.length - 1] - m.x0, d = isFinite(m.c) ? D.semiancho(m.a, m.b, m.c) : 0, nec = d + 2 * s;
      if (Math.min(izq, der) < nec) out.push("Perfil " + esc(p.id) + ": un lado tiene " + sig(Math.min(izq, der)) + " m desde el centro y el escarpe ocupa unos ±" + sig(nec) + " m; sin superficie lejana a ambos lados, b y κt se confunden. Alarga el perfil.");
      var tmax = Math.abs(D.pendienteCentro(m.a, m.b, m.c, m.kt) - m.b), cMax = isFinite(m.c) ? m.c - Math.sign(m.a) * m.b : Infinity;
      if (isFinite(cMax) && tmax > 0.85 * cMax) out.push("Perfil " + esc(p.id) + ": la pendiente máxima está cerca del ángulo inicial. Un escarpe con cara libre o recién formado no se degrada todavía por difusión (Wallace, 1977): la edad no es confiable.");
      if (r.longCorr > ultimo.opc.longCorr) ondas.push([p.id, r.longCorr, r.nEf]);
      if (Math.abs(2 * m.a) > 20) out.push("Perfil " + esc(p.id) + ": con más de 20 m de desplazamiento la difusión lineal está menos probada (Pelletier et al., 2006, la respaldan hasta 20 m).");
    });
    if (ondas.length && ultimo.opc.eventos !== 2) out.push((ondas.length > 1 ? "Perfiles " : "Perfil ") + ondas.map(function (q) { return esc(q[0]); }).join(", ") + ": el terreno se aparta del modelo en ondas de varios metros. Es normal en un escarpe real y el intervalo ya lo cuenta (longitud de correlación de " + ondas.map(function (q) { return sig(q[1]); }).join(", ") + " m). Si en la figura ves un escalón o un quiebre, prueba dos eventos o recorta el perfil.");
    if (R.perfiles.length > 1) {
      var chi = C.porAngulo[k].chi2Min, gl = R.perfiles.length - 1;
      if (chi > gl + 3 * Math.sqrt(2 * gl) + 1) out.push("Los perfiles no son coherentes con un solo κt (χ² de dispersión " + sig(chi) + " para " + gl + " grados de libertad): o no tienen la misma edad o la erosión varió entre ellos. El intervalo conjunto ya se multiplicó por " + sig(C.porAngulo[k].escala) + ". Mira las curvas de cada perfil.");
    }
    if (sesgo > 0 && sesgo > 0.3 * C.percentiles.p50) out.push("Más del 30 % de κt podría deberse al suavizado del DEM. Con un DEM de este tamaño de píxel la edad es poco confiable: usa LiDAR o un levantamiento de campo.");
    if (cero > 0.02) out.push("En el " + sig(cero * 100) + " % de las muestras, κt corregido por el DEM sale ≤ 0: el escarpe es demasiado angosto para este DEM.");
    if (ultimo.opc.eventos === 2) out.push("Con dos eventos se fija la proporción del salto y se usa solo el ángulo inicial central. La tabla por ángulo y Δχ² son del ajuste de un evento como referencia. Si la proporción está mal, las dos edades también.");
    return out;
  }

  function tablaPerfiles() {
    var R = ultimo.res, angs = ultimo.opc.angulos, filas = [];
    var cab = "<thead><tr><th>Perfil</th><th class='num'>Puntos</th><th class='num'>2a (m)</th><th class='num'>b</th><th class='num'>θ máx</th><th class='num'>κt (m²)</th><th class='num'>68 %</th><th class='num'>RMS (cm)</th>" + (angs.length > 1 ? "<th class='num'>κt por ángulo</th>" : "") + "</tr></thead>";
    R.perfiles.forEach(function (r, i) {
      var m = r.central.ajuste.mejor, inc = r.central.inc, iv = A.intervalo(inc.kts, inc.dchi, 1);
      filas.push("<tr><td>" + esc(ultimo.perfiles[i].id) + "</td><td class='num'>" + ultimo.perfiles[i].x.length + "</td><td class='num'>" + sig(Math.abs(2 * m.a)) + "</td><td class='num'>" + sig(m.b) + "</td><td class='num'>" + f1(grados(Math.abs(D.pendienteCentro(m.a, m.b, m.c, m.kt))), 1) + "°</td><td class='num'>" + sig(m.kt) + "</td><td class='num'>" + intervaloTxt(iv) + "</td><td class='num'>" + sig(inc.rms * 100) + "</td>" +
        (angs.length > 1 ? "<td class='num'>" + r.porAngulo.map(function (p) { return (isFinite(p.angulo) ? f1(p.angulo, 0) + "°: " : "") + sig(p.ajuste.mejor.kt); }).join(" · ") + "</td>" : "") + "</tr>");
    });
    $("r-tabla").innerHTML = cab + "<tbody>" + filas.join("") + "</tbody>";
  }

  function noLineal() {
    var R = ultimo.res, t = ["<p class='nota'>Con la misma geometría del ajuste lineal, el perfil se integra con la ley de transporte de Andrews y Bucknam (1987), q = −K(1 + 5S²)S, y se busca el Kt que mejor lo reproduce. Si el RMS no lineal es claramente menor, la forma del escarpe se explica mejor con transporte no lineal y la edad lineal podría estar sesgada. No se convierte en edad porque K no es comparable con el κ calibrado con difusión lineal.</p><div class='tabla' tabindex='0' role='region' aria-label='Tabla, se desliza de lado'><table><thead><tr><th>Perfil</th><th class='num'>κt lineal (m²)</th><th class='num'>RMS lineal (cm)</th><th class='num'>Kt no lineal (m²)</th><th class='num'>RMS no lineal (cm)</th></tr></thead><tbody>"];
    R.perfiles.forEach(function (r, i) {
      t.push("<tr><td>" + esc(ultimo.perfiles[i].id) + "</td><td class='num'>" + sig(r.central.ajuste.mejor.kt) + "</td><td class='num'>" + sig(r.central.inc.rms * 100) + "</td><td class='num'>" + sig(r.noLineal.Kt) + "</td><td class='num'>" + sig(r.noLineal.rms * 100) + "</td></tr>");
    });
    t.push("</tbody></table></div><p class='nota'>El ajuste no lineal no reajusta 2a, b ni x₀ (usa los del lineal), así que su RMS es una cota superior.</p>");
    $("r-nl-cont").innerHTML = t.join("");
  }

  // ------------------------------------------------------------------ exportar
  // El nombre del perfil es texto libre: entre comillas si lleva comas, y sin que Excel lo tome por fórmula.
  function celdaCsv(t) {
    t = String(t);
    if (/^[\s\u0000-\u001f]*[=+@-]|^0\d|^\d{16,}$|^\d+e[+-]?\d+$/i.test(t)) t = "'" + t;
    return N.celda(t);
  }
  $("x-svg").addEventListener("click", function () { var s = vigente() && G.completo($("g-perfil")); if (!s) return avisoEstado("Primero ajusta un perfil."); descargar("ajuste-escarpe.svg", G.svgTexto(s), "image/svg+xml"); });
  $("x-png").addEventListener("click", function () { var s = vigente() && G.completo($("g-perfil")); if (!s) return avisoEstado("Primero ajusta un perfil."); G.aPNG(s, 3, function (b) { descargar("ajuste-escarpe.png", b); }); });
  $("x-csv").addEventListener("click", function () {
    if (!vigente()) return avisoEstado("Primero ajusta un perfil.");
    var t = ["perfil,puntos,angulo_inicial_grados,dos_a_m,b,x0_m,kt_m2,kt68_inf,kt68_sup,rms_m"];
    ultimo.res.perfiles.forEach(function (r, i) {
      r.porAngulo.forEach(function (pa) {
        var m = pa.ajuste.mejor, iv = A.intervalo(pa.inc.kts, pa.inc.dchi, 1);
        t.push([celdaCsv(ultimo.perfiles[i].id), ultimo.perfiles[i].x.length, isFinite(pa.angulo) ? pa.angulo : 90, (2 * m.a).toFixed(4), m.b.toFixed(5), m.x0.toFixed(3), m.kt.toFixed(4), iv.lo ? iv.lo.toFixed(4) : "", iv.hi ? iv.hi.toFixed(4) : "", pa.inc.rms.toFixed(5)].join(","));
      });
    });
    var C = ultimo.res.combinado.percentiles, R = resultado("perfil"), E = R.E;
    t.push("");
    if (ejemploPerfil()) t.push("# Datos de ejemplo o derivados del ejemplo");
    if (R.eventos) t.push("# Filas por ángulo y conjunto de referencia: un evento sin corrección del DEM");
    t.push("# conjunto: kt p2.5,p16,p50,p84,p97.5 = " + [C.p2, C.p16, C.p50, C.p84, C.p97].map(function (v) { return v.toFixed(4); }).join(","));
    function resumen(nombre, p) {
      t.push("# " + nombre + " p2.5,p16,p50,p84,p97.5 = " + [p.p2, p.p16, p.mediana, p.p84, p.p97].map(function (v) { return v.toFixed(4); }).join(","));
    }
    t.push("# sesgo DEM restado " + R.sesgo.toFixed(4) + " m2" + (E ? ", kappa (m2/ka) " + JSON.stringify(R.kappa) : ""));
    if (R.eventos) {
      t.push("# dos eventos, fracción reciente " + ultimo.opc.fraccion + ", RMS (m) " + dosEventos().rms.toFixed(5));
      R.eventos.forEach(function (e) {
        resumen("kt " + e.cual + " (m2)", e.kt);
        if (e.E) resumen("edad " + e.cual + " (ka)", e.E);
      });
    } else {
      resumen("kt usado (m2)", R.kt);
      if (E) resumen("edad (ka)", E);
    }
    descargar("resultados-escarpe.csv", t.join("\n"), "text/csv");
  });
  $("x-modelo").addEventListener("click", function () {
    if (!vigente()) return avisoEstado("Primero ajusta un perfil.");
    var t = ["perfil,distancia_m,elevacion_m,modelo_m,residuo_m"];
    ultimo.perfiles.forEach(function (p, i) {
      var zm = D.perfil(p.x, parModelo(i));
      p.x.forEach(function (x, k) { t.push([celdaCsv(p.id), x, p.z[k], zm[k].toFixed(4), (p.z[k] - zm[k]).toFixed(4)].join(",")); });
    });
    if (ejemploPerfil()) t.push("# Datos de ejemplo o derivados del ejemplo");
    descargar("perfil-modelo.csv", t.join("\n"), "text/csv");
  });
  $("x-enlace").addEventListener("click", function () {
    var e = leerEstado(), url = location.href.split("#")[0] + "#d=" + encodeURIComponent(JSON.stringify(e));
    if (url.length > 60000) { avisoEstado("Los datos son demasiado grandes para un enlace; usa el archivo CSV."); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { avisoEstado("Enlace copiado."); }, function () { window.prompt("Copia este enlace:", url); });
  });
  $("x-borrar").addEventListener("click", function () {
    if (compartido) return $("volver-local").click();
    if (!window.confirm("¿Borrar los perfiles, las medidas y los datos del escarpe?")) return;
    try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
    history.replaceState(null, "", location.pathname); location.reload();
  });

  // ------------------------------------------------------------------ pendiente y desplazamiento
  var EJ_MED = "# Ejemplo sintético: κt = 10 m², cara inicial de 33°, ruido de 0.8° en la pendiente\n# 2a (m), θ máx (°), b\n1.2, 8.0, 0.060\n2.0, 12.5, 0.045\n3.0, 16.8, 0.048\n4.5, 22.5, 0.061\n6.0, 25.1, 0.047\n8.0, 28.6, 0.062";
  var HANKS = [{ kt: 9, alfa: 0.5 }, { kt: 16, alfa: 0.6 }, { kt: 25, alfa: 0.7 }];
  function listaNumerica(id) {
    var t = $(id).value.trim();
    // Revisar también los miles dentro de una lista con varias entradas.
    if (/(^|[;\s])[-+]?\d{1,3}(?:\.\d{3})+,\d+(?=$|[;\s])/.test(t)) return [NaN];
    return N.lista(t);
  }
  function avisoMiles(id) {
    return $(id).value.split(/[;\s]+/).some(N.pareceMiles) ? "Se usan decimales (1.200 = 1,2). Escribe los miles sin separador." : "";
  }
  function avisarComaInicial(id, unidad, avisos) {
    var t = $(id).value.trim(), v = N.numero(t);
    if (/^,\d/.test(t) && v > 0) {
      avisos.push("La coma inicial indica un decimal. Se usa " + String(v).replace(".", ",") + " " + unidad +
        ". La versión anterior omitía esa coma. Comprueba la curva si abriste un enlace o datos guardados.");
    }
  }
  function calcularPendiente() {
    var leidas = Perfil.leerMediciones($("s-texto").value), datos = leidas.datos, avisos = [];
    if (leidas.malas.length) avisos.push("No entendí " + (leidas.malas.length === 1 ? "la línea " : "las líneas ") + leidas.malas.slice(0, 5).join(", ") + (leidas.malas.length > 5 ? " y " + (leidas.malas.length - 5) + " más" : "") + ". Con coma decimal, separa con punto y coma: 1,2; 8,0; 0,06.");
    var c = medicionesActuales().c;
    if (isNaN(c)) {
      ["s-tabla", "s-cifras", "g-pendiente"].forEach(function (id) { $(id).textContent = ""; });
      $("s-aviso").textContent = "Elige un ángulo inicial entre 15° y 89° o una cara vertical.";
      guardar(); return;
    }
    if (leidas.malas.length) avisos.push("Usa un salto distinto de cero y una pendiente mayor que 0° y menor que 90°.");
    if (datos.some(function (d) { return Math.abs(d.b) >= Math.tan(d.th * Math.PI / 180); })) avisos.push("Hay filas con la pendiente lejana igual o mayor que la máxima, y no dan κt. La lejana va como tangente: 10° se escribe 0.176.");
    var miles = avisoMiles("s-texto") || avisoMiles("s-curvas");
    if (miles) avisos.push(miles);
    var bCurva = num("s-b") || 0;
    var curvas = listaNumerica("s-curvas");
    avisarComaInicial("s-curvas", "m²", avisos);
    if (!curvas.every(function (v) { return isFinite(v) && v > 0; })) avisos.push("Se omitieron curvas. Usa κt positivos sin separador de miles, separados por punto y coma si llevan coma decimal.");
    curvas = curvas.filter(function (v) { return isFinite(v) && v > 0; });
    $("s-aviso").textContent = avisos.join(" ");
    var maxA = Math.max(10, Math.max.apply(null, datos.map(function (d) { return d.dosA; }).concat([0])) * 1.15);
    var series = [], aa = [];
    for (var v = 0.05; v <= maxA; v += maxA / 200) aa.push(v);
    curvas.forEach(function (kt, i) {
      series.push({ tipo: "linea", x: aa, y: aa.map(function (a2) { return grados(D.pendienteCentro(a2 / 2, bCurva, c, kt)) - grados(bCurva); }), clase: "s-p" + (i % 6), texto: "κt = " + kt + " m²" });
    });
    if ($("s-hanks").checked) HANKS.forEach(function (h) {
      series.push({ tipo: "linea", x: aa, y: aa.map(function (a2) { return grados(D.pendienteCentroHanks21(a2 / 2, 0.1, h.alfa, h.kt)) - grados(0.1); }), clase: "s-hanks discontinua", texto: h.kt === 16 ? "Hanks et al. 1984: κt 9, 16, 25 m²" : undefined });
    });
    var res = datos.map(function (d) {
      var tanTh = Math.tan(d.th * Math.PI / 180);
      return { d: d, kt: D.ktDesdePendiente(d.dosA / 2, d.b, c, tanTh), exceso: grados(tanTh) - grados(d.b) };
    });
    series.push({ tipo: "puntos", x: res.map(function (r) { return r.d.dosA; }), y: res.map(function (r) { return r.exceso; }), clase: "s-obs", r: 3.5, texto: datos.length ? "Mediciones" : undefined });
    var ymax = Math.max(isFinite(c) ? grados(c) : 45, Math.max.apply(null, res.map(function (r) { return r.exceso; }).concat([0])) * 1.1);
    G.grafico($("g-pendiente"), { titulo: "Pendiente máxima contra desplazamiento", alto: 380, etqX: "Desplazamiento 2a (m)", etqY: "θ máx − θ lejana (°)", limX: [0, maxA], limY: [0, ymax], series: series, leyenda: "abajo-der" });
    var kts = res.map(function (r) { return r.kt; }).filter(function (v) { return isFinite(v) && v > 0; }).sort(function (a, b) { return a - b; });
    var cif = [];
    if (kts.length) {
      var lg = kts.map(Math.log), mu = lg.reduce(function (a, b) { return a + b; }, 0) / lg.length;
      var sd = Math.sqrt(lg.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / Math.max(1, lg.length - 1));
      cif.push(cifra("κt (mediana de " + kts.length + ")", sig(A.percentil(kts, 0.5)) + " m²", "rango " + sig(kts[0]) + "–" + sig(kts[kts.length - 1]) + " m²", true));
      if (kts.length > 2) cif.push(cifra("Media geométrica", sig(Math.exp(mu)) + " m²", "error de la media: ×/÷ " + sig(Math.exp(sd / Math.sqrt(kts.length)))));
    }
    $("s-cifras").innerHTML = cif.join("");
    $("s-tabla").innerHTML = res.length ? "<thead><tr><th class='num'>2a (m)</th><th class='num'>θ máx</th><th class='num'>b</th><th class='num'>κt (m²)</th></tr></thead><tbody>" + res.map(function (r) {
      return "<tr><td class='num'>" + sig(r.d.dosA) + "</td><td class='num'>" + f1(r.d.th, 1) + "°</td><td class='num'>" + sig(r.d.b) + "</td><td class='num'>" + (isFinite(r.kt) ? (r.kt === 0 ? "cara sin degradar" : sig(r.kt)) : "pendiente ≤ lejana") + "</td></tr>";
    }).join("") + "</tbody>" : "";
    guardar();
  }
  ["s-texto", "s-ang", "s-b", "s-curvas"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      ["s-tabla", "s-cifras", "g-pendiente"].forEach(function (k) { $(k).textContent = ""; });
      $("s-aviso").textContent = "Pulsa Calcular para actualizar las curvas y la tabla.";
      guardar();
    });
  });
  $("s-ejemplo").addEventListener("click", function () { if ($("s-texto").value.trim() && $("s-texto").value.trim() !== EJ_MED && !window.confirm("¿Cambiar tus medidas por las del ejemplo?")) return; datosEjemplo.pendiente = true; $("s-texto").value = EJ_MED; calcularPendiente(); });
  $("s-calcular").addEventListener("click", calcularPendiente);
  ["s-hanks", "s-cara"].forEach(function (id) { $(id).addEventListener("change", calcularPendiente); });
  $("s-desde-ajuste").addEventListener("click", function () {
    if (!vigente()) return avisoEstado("Primero ajusta perfiles en «El perfil».");
    var previas = $("s-texto").value.trim(), central = ultimo.res.perfiles[0].central;
    if (previas && !!ejemploPerfil() !== ejemploMediciones()) return avisoEstado("No mezcles ejemplos y medidas propias. Vacía primero la lista o cambia de perfil.");
    if (previas && medicionesActuales().c !== central.c) return avisoEstado("Las caras iniciales no coinciden. Revisa el ángulo antes de agregar los perfiles.");
    if (dosEventos() && !window.confirm("La pendiente resume un solo evento. ¿Agregar la referencia de un evento?")) return;
    $("s-cara").value = isFinite(central.c) ? "ang" : "vertical";
    if (isFinite(central.c)) $("s-ang").value = central.angulo;
    visibles();
    datosEjemplo.pendiente = !!ejemploPerfil();
    var t = ultimo.res.perfiles.map(function (r) {
      var m = r.central.ajuste.mejor;
      return [Math.abs(2 * m.a), grados(Math.sign(m.a) * D.pendienteCentro(m.a, m.b, m.c, m.kt)), Math.sign(m.a) * m.b].join("; ");
    });
    $("s-texto").value = (previas ? $("s-texto").value.replace(/\s+$/, "") + "\n" : "") + "# Derivado del ajuste de un evento, sin corregir el DEM\n" + t.join("\n");
    calcularPendiente();
  });

  // ------------------------------------------------------------------ modelo directo
  function dibujarDirecto() {
    var dosA = num("f-2a"), b = num("f-b"), ang = num("f-ang"), kap = num("f-k");
    var edades = listaNumerica("f-edades"), elegida = num("f-edad"), notas = [];
    avisarComaInicial("f-edades", "ka", notas);
    if (avisoMiles("f-edades")) notas.push(avisoMiles("f-edades"));
    if (!edades.every(function (v) { return isFinite(v) && v >= 0; })) notas.push("Se omitieron edades inválidas. No uses separador de miles. Con coma decimal, usa punto y coma entre edades.");
    edades = edades.filter(function (v) { return isFinite(v) && v >= 0 && v !== elegida; });
    if (edades.length > 7) notas.push("Se muestran hasta 8 edades, incluida la elegida.");
    edades = [elegida].concat(edades.slice(0, 7)).sort(function (p, q) { return p - q; });
    if (!(dosA > 0) || !isFinite(b) || !(ang >= 15 && ang <= 90) || !(kap > 0) ||
        !(elegida >= 0 && elegida <= 1000) || !isFinite(kap * edades[edades.length - 1]) ||
        (ang < 89.99 && Math.tan(ang * Math.PI / 180) <= b)) {
      ["f-tabla", "g-directo", "g-directo-pend"].forEach(function (id) { $(id).textContent = ""; });
      $("f-aviso").textContent = "Revisa la edad, el salto y κ. La cara inicial (15° a 90°) debe ser más empinada que el terreno.";
      guardar(); return;
    }
    $("f-aviso").textContent = notas.join(" ");
    var c = ang >= 89.99 ? Infinity : Math.tan(ang * Math.PI / 180), a = dosA / 2;
    var ktMax = kap * (edades[edades.length - 1] || 1), ancho = Math.max(6 * Math.sqrt(ktMax) + (isFinite(c) ? D.semiancho(a, b, c) : 0), dosA * 3, 10);
    var xs = [];
    for (var v = -ancho; v <= ancho + 1e-9; v += ancho / 300) xs.push(v);
    var series = [{ tipo: "linea", x: xs, y: Array.from(D.perfil(xs, { z0: 0, b: b, x0: 0, c: c, eventos: [{ a: a, kt: 0 }] })), clase: "s-ini discontinua", texto: "Inicial" }];
    var nl = $("f-nl").checked, filas = [], z0nl = null, instantes = null;
    if (nl) {
      var paso = Math.max(0.05, ancho / 1500), xg = [];
      for (v = -ancho * 1.6; v <= ancho * 1.6; v += paso) xg.push(v);
      z0nl = D.perfilInicial(xg, 0, b, 0, a, c);
      instantes = D.integrar(z0nl, paso, edades.filter(function (t) { return t > 0; }).map(function (t) { return t * kap; }), { ley: "andrews-bucknam" });
    }
    edades.filter(function (t) { return t > 0; }).forEach(function (t, i) {
      var kt = t * kap;
      series.push({ tipo: "linea", x: xs, y: Array.from(D.perfil(xs, { z0: 0, b: b, x0: 0, c: c, eventos: [{ a: a, kt: kt }] })), clase: "s-p" + (i % 6), texto: sig(t) + " ka (κt = " + sig(kt) + " m²)" });
      var fila = { t: t, kt: kt, th: grados(D.pendienteCentro(a, b, c, kt)) };
      if (nl) {
        var o = instantes[i], step = (xg[1] - xg[0]);
        var zz = xs.map(function (x) { var f = (x - xg[0]) / step, k = Math.floor(f), w = f - k; return o.z[k] * (1 - w) + o.z[k + 1] * w; });
        series.push({ tipo: "linea", x: xs, y: zz, clase: "s-p" + (i % 6) + " punteada", texto: i === 0 ? "No lineal (punteadas)" : undefined });
        var mx = 0; for (var k = 1; k < o.z.length; k++) mx = Math.max(mx, Math.abs((o.z[k] - o.z[k - 1]) / step));
        fila.thNL = grados(mx);
      }
      filas.push(fila);
    });
    G.grafico($("g-directo"), { titulo: "Degradación del escarpe", alto: 360, etqX: "Distancia (m)", etqY: "Elevación relativa (m)", limX: [-ancho, ancho], series: series, leyenda: "arriba-izq" });
    var tt = [], th = [];
    for (var lt = -2; lt <= Math.log10(Math.max(1, edades[edades.length - 1] || 1) * 3); lt += 0.02) { var tq = Math.pow(10, lt); tt.push(tq); th.push(grados(D.pendienteCentro(a, b, c, tq * kap))); }
    G.grafico($("g-directo-pend"), { titulo: "Pendiente máxima en el tiempo", alto: 240, logX: true, etqX: "Edad (ka)", etqY: "Pendiente máxima (°)", limX: [tt[0], tt[tt.length - 1]], limY: [0, Math.max(isFinite(c) ? ang : 60, 1)],
      series: [{ tipo: "linea", x: tt, y: th, clase: "s-mod", texto: "Difusión lineal" }], leyenda: "abajo-izq" });
    $("f-tabla").innerHTML = "<thead><tr><th class='num'>Edad (ka)</th><th class='num'>κt (m²)</th><th class='num'>Pendiente máxima</th>" + (nl ? "<th class='num'>No lineal</th>" : "") + "</tr></thead><tbody>" +
      filas.map(function (f) { return "<tr><td class='num'>" + sig(f.t) + "</td><td class='num'>" + sig(f.kt) + "</td><td class='num'>" + f1(f.th, 1) + "°</td>" + (nl ? "<td class='num'>" + f1(f.thNL, 1) + "°</td>" : "") + "</tr>"; }).join("") + "</tbody>";
    guardar();
  }
  ["f-edad", "f-2a", "f-b", "f-ang", "f-k", "f-edades"].forEach(function (id) { $(id).addEventListener("change", dibujarDirecto); });
  $("f-nl").addEventListener("change", dibujarDirecto);

  // ------------------------------------------------------------------ inicio
  function ruta() {
    var h = location.hash.slice(1);
    if (h.indexOf("ficha-") === 0 && window.Fichas.existe(h.slice(6))) window.Fichas.abrir(h.slice(6), true);
    else if (h === "informe") window.Informe.abrir(true);
    else if (esPanel(h)) abrirPanel(h, true);
    else vista("inicio", "inicio", true);
  }
  function estadoValido(e) {
    return !!e && typeof e === "object" && !Array.isArray(e) && CAMPOS.some(function (id) { return Object.hasOwn(e, id); }) &&
      CAMPOS.every(function (id) { return e[id] === undefined || ["string", "boolean", "number"].includes(typeof e[id]); });
  }
  function inicial() {
    var e = null, enlace = false;
    if (location.hash.indexOf("#d=") === 0) { try { e = JSON.parse(decodeURIComponent(location.hash.slice(3))); enlace = !!e; } catch (x) { e = null; avisoEstado("No se pudo leer el enlace. Se conservan tus datos guardados."); } }
    if (enlace && !estadoValido(e)) {
      e = null; enlace = false; avisoEstado("No se pudo leer el enlace. Se conservan tus datos guardados.");
    }
    if (!e) { try { e = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (x) { e = null; } }
    if (!enlace && history.state && history.state.enlace) { e = history.state.enlace; compartido = true; }
    if (e && !estadoValido(e)) {
      e = null; enlace = false; avisoEstado("No se pudo leer el estado. Comprueba el enlace o los datos guardados.");
    }
    // La versión anterior guardaba sola el ejemplo inicial: si sigue intacto, no son datos de la persona.
    if (e && !e.v && !enlace) {
      if (e["p-texto"] === Ejemplos.generar("uno").texto) { e["p-texto"] = ""; e["k-preset"] = ""; }
      if (String(e["s-texto"] || "").trim() === EJ_MED) e["s-texto"] = "";
    }
    if (e) {
      ponerEstado(e);
      datosEjemplo.perfil = !!e.perfilSintetico || !!ejemploPerfil();
      datosEjemplo.pendiente = !!e.medidasSinteticas || ejemploMediciones();
    }
    compartido = compartido || enlace;
    $("sesion-enlace").classList.toggle("oculto", !compartido);
    comprobarPreset(); aplicarPreset(true); visibles(); resumenPerfiles();
    arrancando = false;
    if (enlace) { var in_ = e["p-texto"] && String(e["p-texto"]).trim() ? "ajuste" : "pendiente"; history.replaceState({ enlace: leerEstado() }, "", "#" + in_); }
    ruta(); alDia();
  }
  if (window.Metodologia) Metodologia.pintar($("metodologia"));
  window.addEventListener("popstate", ruta);
  // Con la página ya abierta, tocar un enlace solo cambia el ancla. Hay que volver a cargar para leerlo.
  window.addEventListener("hashchange", function () { if (location.hash.indexOf("#d=") === 0) location.reload(); });

  // Lo que usan las fichas y el informe.
  window.Escarpes = {
    $: $, num: num, leer: N.numero, sig: sig, f1: f1, esc: esc, grados: grados, vista: vista, abrirPanel: abrirPanel, aviso: avisoEstado, visibles: visibles, guardar: guardar,
    poner: function (id, v) { var el = $(id); if (id === "p-texto" || id === "s-texto") cambiarTexto(id, v); else if (el.type === "checkbox") el.checked = !!v; else el.value = v; },
    perfiles: perfilesActuales, ultimo: function () { return vigente() ? ultimo : null; }, alDia: alDia, ajustando: function () { return enCurso ? Math.round(progreso * 100) : -1; }, fallo: function () { return falloAjuste; },
    mediciones: medicionesActuales, resultado: resultado, fuentes: fuentes, fuente: fuente, kappa: kappaActual, avisoSalto: avisoSalto, avisoLaderas: avisoLaderas, preset: function () { return KAPPA.filter(function (k) { return k.id === $("k-preset").value; })[0] || null; },
    ponerPreset: function (id) { $("k-preset").value = id; aplicarPreset(false); actualizarEdades(); guardar(); }, textoKappa: textoKappa, revisarEdades: actualizarEdades,
    avisos: function () { return vigente() ? avisos(resultado("perfil").cero, sesgoActual()) : []; }, parModelo: parModelo, dibujarPerfil: graficoPerfil, histograma: histograma, sesgo: sesgoActual,
    ejemploPerfil: ejemploPerfil, ejemploMediciones: ejemploMediciones, abrirEjemplo: function () {
      var propio = $("p-texto").value.trim() || $("s-texto").value.trim();
      if (propio && !window.confirm("El ejemplo reemplaza tu perfil y tus medidas. ¿Abrirlo?")) return; datosEjemplo.pendiente = true; $("s-texto").value = EJ_MED; cargarEjemplo(Ejemplos.generar("uno")); guardar(); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicial); else inicial();
})();
