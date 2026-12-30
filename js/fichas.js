/* El inicio y las fichas. Cada ficha pregunta una cosa y escribe en los mismos campos que las secciones completas,
   así que da igual por dónde se entre. Los dibujos salen de js/paisaje.js, con la forma que da el modelo. */
/* global Escarpes, Informe, Paisaje, Difusion, Perfil */
(function () {
  "use strict";
  var E = window.Escarpes, I = window.Informe, D = Difusion, $ = E.$, esc = E.esc, sig = E.sig, f1 = E.f1, plural = I.plural;
  var visto = 0, elegida = 0, borrador = null, abierta = null, v = $("vista-ficha");
  var tan = function (g) { return Math.tan(g * Math.PI / 180); }, T33 = tan(33);
  function chip(attr, valor, texto, activa, extra) { return "<button type='button' " + attr + "='" + esc(valor) + "' aria-pressed='" + (activa ? "true" : "false") + "'" + (extra || "") + ">" + texto + "</button>"; }

  /* Número grande con deslizador. log: el recorrido es por factores, para que sirva igual con 0.5 que con 50. */
  var CONTROL = {
    salto: { et: "Salto vertical", ayuda: "entre las dos superficies, no la altura de la cara", u: "m", min: 0.2, max: 30, log: true, dec: 1 },
    pendiente: { et: "Lo más empinado de la cara", u: "°", min: 1, max: 40, dec: 1 },
    terreno: { et: "El terreno a los lados", ayuda: "0 si es plano", u: "°", min: 0, max: 15, dec: 1 },
    edad: { et: "Edad", u: "años", min: 100, max: 200000, log: true, dec: 0 },
    tsalto: { et: "Salto vertical", u: "m", min: 0.2, max: 30, log: true, dec: 1 },
    ritmo: { et: "Qué tan rápido se suaviza", ayuda: "κ, en m² cada mil años", u: "m²/ka", min: 0.1, max: 20, log: true, dec: 1 }
  };
  function aPos(c, x) { x = Math.max(c.min, Math.min(c.max, x)); return 1000 * (c.log ? Math.log(x / c.min) / Math.log(c.max / c.min) : (x - c.min) / (c.max - c.min)); }
  function dePos(c, p) {
    var x = c.log ? c.min * Math.pow(c.max / c.min, p / 1000) : c.min + (c.max - c.min) * p / 1000;
    if (c.dec === 0) { var m = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1)); return Math.round(x / m) * m; }
    return x < 1 ? +x.toFixed(2) : +x.toFixed(1);
  }
  function numero(x, c) { return x === null || !isFinite(x) ? "" : c.dec === 0 ? String(Math.round(x)) : String(+x.toFixed(x < 1 ? 2 : 1)); }
  function control(k, valor, base) {
    var c = CONTROL[k], pos = aPos(c, valor === null || !isFinite(valor) ? base : valor);
    return "<div class='f-control" + (valor === null ? " sin" : "") + "' data-control='" + k + "'><div class='f-linea'><label for='c-" + k + "'>" + c.et + (c.ayuda ? "<small>" + c.ayuda + "</small>" : "") + "</label><span class='f-num'><input id='c-" + k + "' inputmode='decimal' autocomplete='off' value='" + numero(valor, c) + "' placeholder='?' size='4'><span class='f-u" + (c.u === "°" ? " grado" : "") + "'>" + c.u + "</span></span></div>" +
      "<input type='range' min='0' max='1000' value='" + Math.round(pos) + "' style='--p:" + (pos / 1000).toFixed(3) + "' aria-label='" + c.et + "' aria-valuetext='" + (valor === null ? "sin poner" : numero(valor, c) + " " + c.u) + "'></div>";
  }

  // ---------------------------------------------------------------- medidas de pendiente: una línea de texto por medida
  function lineas() { return $("s-texto").value.split(/\r?\n/); }
  function medidas() {
    var o = []; lineas().forEach(function (l, i) { var r = Perfil.leerMediciones(l).datos[0]; if (r) o.push({ i: i, dosA: r.dosA, th: r.th, bg: E.grados(r.b) }); });
    return o;
  }
  function actual() { var l = medidas(); if (borrador || !l.length) return borrador = borrador || { dosA: null, th: null, bg: null }; elegida = Math.min(elegida, l.length - 1); return l[elegida]; }
  function ponerMedida(campo, x) {
    var m = actual(); m[campo] = x;
    if (m === borrador && (!(m.dosA > 0) || !(m.th > 0))) return;
    var t = [+m.dosA.toFixed(3), +m.th.toFixed(2), +tan(m.bg || 0).toFixed(5)].join(", "), l = lineas();
    if (m === borrador) { E.poner("s-texto", ($("s-texto").value.trim() ? $("s-texto").value.replace(/\s+$/, "") + "\n" : "") + t); borrador = null; elegida = medidas().length - 1; }
    else { l[m.i] = t; E.poner("s-texto", l.join("\n")); }
  }
  function ktDe(m) { var c = E.mediciones().c; return m && m.dosA > 0 && m.th > 0 && !isNaN(c) ? D.ktDesdePendiente(m.dosA / 2, tan(m.bg || 0), c, tan(m.th)) : NaN; }

  // ---------------------------------------------------------------- qué clima
  var CLIMAS = [["bonneville-exacta", "Seco, como Utah"], ["avouac93", "Seco, rango amplio"], ["hotan", "Desierto, como Xinjiang"], ["california", "Costa mediterránea, como California"], ["rin-alto", "Templado con vegetación, como el Alto Rin"], ["rin-bajo", "Templado húmedo, como el Bajo Rin"], ["humedo", "Húmedo, rango muy amplio"], ["ninguno", "Tropical húmedo, como la Amazonía"], ["propio", "Tengo un κ de mi zona"]];
  var FUENTE = { "bonneville-exacta": "Hanks y otros (1984), ajustado a esta fórmula", "bonneville-h84": "Hanks y otros (1984)", avouac93: "Avouac (1993)", hotan: "Avouac y Peltzer (1993)", california: "Hanks y otros (1984)", "rin-alto": "Nivière y Marquis (2000)", "rin-bajo": "Camelbeeck y otros (2001)", humedo: "Richardson y otros (2019)" };
  function kappaCentral() { var k = E.kappa(); return !k ? 1.3 : k.modo === "normal" ? k.media : Math.sqrt(k.min * k.max); }

  var F = {
    perfil: {
      nombre: "El perfil", da: "Te da el salto y cuánto se suavizó", panel: "ajuste", sigue: "Siguiente: el clima", va: "clima",
      estado: function () {
        var U = E.ultimo(), L = $("p-texto").value.trim();
        var r = U && E.resultado("perfil");
        return { hay: !!U, parcial: !!L, texto: U ? "Salto de " + sig(I.salto(U, 0)) + " m, " + (r.eventos ? "κt último " + sig(r.eventos[1].kt.mediana) : "κt " + sig(r.kt.mediana)) + " m²" : E.ajustando() >= 0 ? "Ajustando…" : "Falta algo para ajustarlo" };
      },
      datos: function () {
        var t = $("p-texto").value, L = E.perfiles(), dem = $("d-origen").value === "dem", hay = L.perfiles.length > 0 && t.trim();
        return "<h2 tabindex='-1'>¿Tienes el perfil del terreno?</h2>" +
          "<p class='f-et'>Dos columnas en metros: distancia y elevación. Cruza el escarpe de frente y sigue un buen trecho a cada lado.</p>" +
          "<textarea class='f-pega' rows='" + (hay ? 4 : 5) + "' spellcheck='false' aria-label='Datos del perfil' placeholder='0, 102.31&#10;0.5, 102.33&#10;1, 102.38&#10;…'></textarea>" +
          "<div class='f-chips'><button type='button' data-archivo>Abrir un archivo</button>" + (t.trim() ? "<button type='button' data-vaciar>Vaciar</button>" : "") + "</div>" +
          (L.perfiles.length > 1 ? "<div><p class='f-et'>Ver el perfil</p><div class='f-chips'>" + L.perfiles.slice(0, 12).map(function (p, i) { return chip("data-ver", i, esc(p.id), i === visto); }).join("") + "</div></div>" : "") +
          "<div><p class='f-et'>¿De dónde salió?</p><div class='f-chips' role='group' aria-label='Origen del perfil'>" + chip("data-origen", "campo", "Medido en campo", !dem) + chip("data-origen", "dem", "De un DEM o LiDAR", dem) + "</div></div>" +
          (dem ? "<label class='f-campo'>Tamaño del píxel<span class='f-num'><input data-pixel inputmode='decimal' autocomplete='off' size='4' value='" + esc($("d-pixel").value) + "'><span class='f-u'>m</span></span></label>" : "");
      },
      escena: function () {
        var U = E.ultimo(), L = E.perfiles().perfiles;
        if (U) { visto = Math.min(visto, U.perfiles.length - 1); var p = U.perfiles[visto]; return { datos: { x: p.x, z: p.z }, par: E.parModelo(visto), original: true, salto: sig(I.salto(U, visto)) + " m" }; }
        if (L.length && L[0].x.length > 3) { // todavía sin ajuste: solo lo medido
          var q = L[Math.min(visto, L.length - 1)]; return { crudo: q };
        }
        return { a: 1.5, b: 0.04, c: T33, kt: 9, apagado: true };
      },
      resultado: function () {
        var U = E.ultimo(), n = E.ajustando(), t = $("p-texto").value.trim();
        if (n >= 0) return { tit: "Tu perfil", vacio: "Ajustando… " + n + " %", nota: "Se prueba qué escarpe suavizado se parece más a lo que mediste." };
        if (!t) return { tit: "El salto y el suavizado", vacio: "Sin perfil", nota: "Si no tienes el perfil, con el salto y la pendiente más fuerte también se puede." };
        if (!U) return { tit: "Tu perfil", vacio: "No se pudo ajustar", aviso: E.fallo() || E.perfiles().avisos.slice(-1)[0] || "" };
        var R = E.resultado("perfil"), av = E.avisos(), k = R.kt, ev = R.eventos;
        var lectura = E.perfiles().avisos;
        if (lectura.length) av.unshift(esc(lectura[0]));
        return { tit: U.perfiles.length > 1 ? "Perfil " + esc(U.perfiles[visto].id) + " y κt de los " + U.perfiles.length : "Tu escarpe",
          filas: [["Salto", sig(I.salto(U, visto)), "m"]].concat(ev ? [["κt último", sig(ev[1].kt.mediana), "m²"], ["κt primero", sig(ev[0].kt.mediana), "m²"]] : [["κt", sig(k.mediana), "m²"]]),
          nota: (ev ? "κt mide cuánto se suavizó lo de cada sismo." : "κt mide cuánto se suavizó: entre " + sig(k.p2) + " y " + sig(k.p97) + " m² con 95 %.") + (R.sesgo ? " Ya sin los " + sig(R.sesgo) + " m² que agrega el DEM." : ""),
          avisoHtml: av.length ? av[0] + (av.length > 1 ? " <button type='button' data-detalle>Ver " + plural(av.length - 1, "aviso más", "avisos más") + "</button>" : "") : "" };
      }
    },
    pendiente: {
      nombre: "La pendiente", da: "Te da lo mismo con dos medidas", panel: "pendiente", sigue: "Siguiente: el clima", va: "clima",
      estado: function () { var M = E.mediciones(); return { hay: M.kts.length > 0, parcial: M.filas.length > 0 || !!borrador && (borrador.dosA > 0 || borrador.th > 0), texto: M.kts.length ? (M.filas.length > 1 ? M.filas.length + " medidas, " : "") + "κt " + sig(M.mediana) + " m²" : "Falta un dato" }; },
      datos: function () {
        var l = medidas(), m = actual();
        return "<h2 tabindex='-1'>¿Cuánto salta y qué tan empinado está?</h2>" +
          (l.length ? "<div class='f-tabs' role='group' aria-label='Medidas'>" + l.slice(0, 12).map(function (_, i) { return chip("data-medida", i, i + 1, !borrador && i === elegida, " aria-label='Medida " + (i + 1) + "'"); }).join("") + "<button type='button' class='mas' data-otra>Otra</button>" + (borrador ? "" : "<button type='button' class='quita' data-quita>Quitar la " + (elegida + 1) + "</button>") + "</div>" : "") +
          control("salto", m.dosA, 3) + control("pendiente", m.th, 17) + control("terreno", m.bg === null ? null : m.bg, 0);
      },
      escena: function () {
        var m = actual(), a = (m.dosA || 3) / 2, b = tan(m.bg || 0), kt = ktDe({ dosA: 2 * a, th: m.th || 17, bg: m.bg || 0 }), c = E.mediciones().c;
        return { a: a, b: b, c: c, kt: isFinite(kt) ? Math.max(kt, 0.001) : 400 * a * a, original: true, salto: m.dosA ? sig(m.dosA) + " m" : "", angulo: m.th && isFinite(kt) ? f1(m.th, 1) + "°" : "", apagado: !m.dosA && !m.th };
      },
      resultado: function () {
        var m = actual(), kt = ktDe(m), M = E.mediciones();
        if (isNaN(M.c)) return { tit: "Ángulo inicial", vacio: "Revisa la cara", aviso: "En Más detalle elige un ángulo entre 15° y 89° o una cara vertical." };
        if (!m.dosA || !m.th) return { tit: "Se suavizó", vacio: m.dosA ? "Falta la pendiente" : m.th ? "Falta el salto" : "Mueve los controles", nota: "El ángulo se mide con clinómetro o brújula en el tramo más empinado de la cara." };
        if (isNaN(kt) || kt === Infinity) return { tit: "Se suavizó", vacio: "No se distingue", aviso: "La cara no está más empinada que el terreno de los lados." };
        if (kt === 0) return { tit: "Se suavizó", vacio: "Casi nada", aviso: "Está tan empinado como el día que nació (" + (isFinite(M.c) ? f1(E.grados(M.c), 0) + "°" : "vertical") + ", supuesto). Es muy joven o tiene cara libre: este método no da su edad." };
        var a = ktDe({ dosA: m.dosA, th: m.th + 1, bg: m.bg }), b = ktDe({ dosA: m.dosA, th: m.th - 1, bg: m.bg });
        return { tit: M.kts.length > 1 ? "Con esta medida se suavizó" : "Se suavizó", filas: [["κt", sig(kt), "m²"]], nota: "Un grado más o menos lo lleva de " + sig(a) + " a " + (isFinite(b) ? sig(b) + " m²." : "un valor sin límite.") + (M.kts.length > 1 ? " Mediana de " + M.kts.length + " medidas: " + sig(M.mediana) + " m²." : ""), aviso: kt < 0.02 * m.dosA * m.dosA ? "La cara está casi como nació: la edad es poco confiable." : "" };
      }
    },
    clima: {
      nombre: "El clima", da: "Te da qué tan rápido se suaviza", panel: "clima", sigue: "Siguiente: la edad", va: "edad",
      estado: function () { var p = E.preset(), k = E.kappa(); return { hay: !!p, texto: !p ? "" : k ? "κ de " + I.kappaTexto(k) + " m²/ka" : p.id === "ninguno" ? "Sin κ para tu zona" : "Revisa el valor" }; },
      datos: function () {
        var p = E.preset(), id = p && p.id, l = CLIMAS.slice(), normal = $("k-modo").value === "normal"; if (id === "bonneville-h84") l.splice(1, 0, ["bonneville-h84", "Utah, valor publicado"]);
        return "<h2 tabindex='-1'>¿Cómo es el clima donde está el escarpe?</h2><div class='f-opciones' role='group' aria-label='Clima'>" + l.map(function (z) { return chip("data-clima", z[0], z[1], z[0] === id); }).join("") + "</div>" +
          (id === "propio" ? "<div class='f-dos'><label class='f-campo'>" + (normal ? "κ media" : "κ mínimo") + "<span class='f-num'><input data-k='k-1' inputmode='decimal' autocomplete='off' size='4' value='" + esc($("k-1").value) + "'></span></label><label class='f-campo'>" + (normal ? "Desviación" : "κ máximo") + "<span class='f-num'><input data-k='k-2' inputmode='decimal' autocomplete='off' size='4' value='" + esc($("k-2").value) + "'><span class='f-u'>m²/ka</span></span></label></div>" : "");
      },
      escena: function () { var p = E.preset(), k = kappaCentral(); return { a: 1.5, b: 0.04, c: T33, kt: p && p.id === "ninguno" ? 30 : Math.min(60, 5 * k), original: true, sinEtiqueta: true }; },
      resultado: function () {
        var p = E.preset(), k = E.kappa();
        if (!p) return { tit: "El terreno se suaviza", vacio: "Elige el más parecido", nota: "En un lugar húmedo la tierra baja más rápido que en un desierto. Por eso la misma forma puede tener edades distintas." };
        if (p.id === "ninguno") return { tit: "El terreno se suaviza", vacio: "Sin valor publicado aquí", nota: "Suele ser más rápido que en un lugar seco. Los valores que reúne esta herramienta no son del trópico y podrían dar edades demasiado viejas. κt te sirve para comparar escarpes de tu zona: el mayor es el más viejo." };
        if (!k) return { tit: "κ", vacio: "Revisa los valores", nota: "Deben ser números mayores que cero, en m² por cada mil años." };
        return { tit: "El terreno se suaviza a", valor: I.kappaTexto(k), u: "m²/ka", nota: "" + (p.id === "propio" ? "Lo mejor es calibrarlo con una terraza o un escarpe datado del mismo lugar." : p.clima + " Fuente: " + FUENTE[p.id] + "."), aviso: p.id === "propio" ? "" : p.laderas ? "Sale casi todo de laderas, no de escarpes fechados, y ninguno es tropical. Da un orden de magnitud, no una fecha." : "Es el dato que más pesa en la edad. Úsalo solo si tu zona se parece." };
      }
    },
    edad: {
      nombre: "La edad", da: "Te da hace cuánto se formó", panel: "edad", sigue: "Ver el informe", va: "informe",
      estado: function () { var R = E.resultado(); return { hay: !!(R && R.E), parcial: !!R, texto: R && R.E ? (R.eventos ? "Último sismo: " + I.rango(R.eventos[1].E) : I.rango(R.E)) + " años" : R ? E.preset() ? "Sin κ no hay años" : "Falta el clima" : "" }; },
      datos: function () {
        var R = E.resultado(), f = E.fuentes(), q = E.fuente(), k = E.kappa(), p = E.preset();
        function pieza(paso, et, val, u, falta) { return "<button type='button' class='f-pieza' data-paso='" + paso + "' style='--t2:" + I.COLOR[paso] + "'><span>" + et + "</span>" + (val ? "<b>" + val + "<small> " + u + "</small></b>" : "<b class='falta'>" + falta + "</b>") + "</button>"; }
        return "<h2 tabindex='-1'>¿Hace cuánto se formó?</h2><p class='f-et'>Cuánto se suavizó, dividido por lo rápido que se suaviza.</p>" +
          "<div class='f-division'>" + pieza(q || "perfil", "Se suavizó (κt)", R ? sig(R.eventos ? R.eventos[1].kt.mediana : R.kt.mediana) : "", "m²", "Poner el perfil o la pendiente") + "<i aria-hidden='true'></i>" + pieza("clima", "Ritmo del lugar (κ)", k ? I.kappaTexto(k) : "", "m²/ka", p ? p.id === "ninguno" ? "Sin valor para tu zona" : "Revisar los valores" : "Elegir el clima") + "</div>" +
          (f.length > 1 ? "<div><p class='f-et'>κt sale de</p><div class='f-chips' role='group' aria-label='Origen de κt'>" + chip("data-fuente", "perfil", "El perfil", q === "perfil") + chip("data-fuente", "pendiente", "La pendiente", q === "pendiente") + "</div></div>" : "");
      },
      escena: function () {
        var q = E.fuente(), U = E.ultimo(), m;
        if (q === "perfil") { var p = E.parModelo(0), a = p.eventos.reduce(function (s, e) { return s + e.a; }, 0); return { a: a, b: p.b, c: p.c, kt: p.eventos[0].kt, par: { z0: 0, b: p.b, x0: 0, c: p.c, quiebre: p.quiebre, eventos: p.eventos }, original: true, lugar: 1 }; }
        if (q === "pendiente") { m = E.mediciones(); var f = m.filas.filter(function (z) { return isFinite(z.kt) && z.kt > 0; })[0]; return { a: f.d.dosA / 2, b: f.d.b, c: m.c, kt: f.kt, original: true }; }
        return { a: 1.5, b: 0.04, c: T33, kt: 9, original: true, apagado: true };
      },
      resultado: function () {
        var R = E.resultado(), p = E.preset();
        if (!R) return { tit: "Se formó hace", vacio: E.ajustando() >= 0 ? "Ajustando el perfil… " + E.ajustando() + " %" : "Falta la forma", nota: "Pon un perfil, o el salto y la pendiente." };
        if (!R.E) return { tit: "Se formó hace", vacio: !p ? "Falta el clima" : "Sin edad en años", nota: !p ? "Elige el lugar más parecido al tuyo." : p.id === "ninguno" ? "κt = " + sig(R.kt.mediana) + " m² sirve para saber qué escarpe de tu zona es más viejo. Para tener años hace falta un κ medido allí." : "Revisa los valores de κ." };
        var e = R.eventos ? R.eventos[1].E : R.E;
        return { tit: R.eventos ? "El último sismo fue hace" : "Se formó hace", valor: I.rango(e), u: "años", nota: "Con 68 % de probabilidad. Con 95 %, de " + I.anios(e.p2) + " a " + I.anios(e.p97) + "." + (R.eventos ? " El primero, de " + I.rango(R.eventos[0].E) + " años." : ""), aviso: E.avisoLaderas() ? "El κ húmedo sale casi todo de laderas, no de escarpes fechados. Es un orden de magnitud, no una fecha." : E.avisoSalto() ? "Tu escarpe es más alto que los que calibran este κ: la edad puede salir varias veces mayor que la real. Mira el detalle." : R.fuente === "pendiente" ? "No incluye el error de tus medidas. Con el perfil completo es más firme." : "" };
      }
    },
    tiempo: {
      nombre: "El tiempo", da: "Mira cómo envejece un escarpe", panel: "directo", sigue: "Ver el informe", va: "informe",
      estado: function () { return { hay: false, texto: "" }; },
      datos: function () { return "<h2 tabindex='-1'>¿Cómo se verá con los años?</h2><p class='f-et'>Mueve la edad. Es un modelo para jugar y entender: no entra en tu informe.</p>" + control("edad", E.num("f-edad") * 1000, 5000) + control("tsalto", E.num("f-2a"), 3) + control("ritmo", E.num("f-k"), 1.1); },
      escena: function () {
        var a = E.num("f-2a") / 2, b = E.num("f-b"), g = E.num("f-ang"), c = g >= 89.99 ? Infinity : tan(g), kt = Math.max(1e-6, E.num("f-edad") * E.num("f-k"));
        // Encuadre fijo: así se ve cambiar la forma y no la escala.
        return { a: a, b: b, c: c, kt: kt, original: true, ancho: Math.max(9 * a, 12), angulo: f1(E.grados(Math.abs(D.pendienteCentro(a, b, c, kt))), 1) + "°" };
      },
      resultado: function () {
        var x = F.tiempo.escena(), g = E.grados(Math.abs(D.pendienteCentro(x.a, x.b, x.c, x.kt)));
        return { tit: "A los " + I.anios(E.num("f-edad")) + " años, lo más empinado tiene", valor: f1(g, 1), u: "°", nota: "Nació con " + (isFinite(x.c) ? f1(E.grados(x.c), 0) + "°" : "90°") + ". Al principio cambia rápido y después cada vez menos." };
      }
    }
  };
  var ORDEN = ["perfil", "pendiente", "clima", "edad", "tiempo"], DATOS = ORDEN.slice(0, 4);
  var CAMPO = { salto: "dosA", pendiente: "th", terreno: "bg" }, DIRECTO = { edad: "f-edad", tsalto: "f-2a", ritmo: "f-k" };

  // ---------------------------------------------------------------- ficha abierta
  function abrir(k, sinPaso) {
    if (k === "informe") return I.abrir();
    if (k !== "pendiente") borrador = null;
    abierta = k; E.vista("ficha", "ficha-" + k, sinPaso); armar();
    if (k === "perfil" || k === "edad") E.alDia();
    if (!sinPaso) { var h = v.querySelector("h2"); if (h) h.focus({ preventScroll: true }); }
  }
  function armar() {
    var x = F[abierta];
    v.innerHTML = "<nav class='f-ruta' aria-label='Fichas'>" + ORDEN.map(function (o) { return "<button type='button' data-paso='" + o + "' style='--tono:" + I.COLOR[o] + "'" + (o === abierta ? " aria-current='step'" : "") + " title='" + F[o].nombre + "'></button>"; }).join("") + "</nav>" +
      "<div class='f-caja' style='--tono:" + I.COLOR[abierta] + "'><div class='f-datos'>" + x.datos() + "</div><div class='f-corte'></div><div class='f-res' aria-live='polite'></div>" +
      "<div class='f-mas'><button type='button' class='boton claro' data-paso='" + x.va + "'>" + x.sigue + "</button><button type='button' class='boton contorno' data-detalle>Más detalle</button></div></div>";
    var t = v.querySelector(".f-pega"); if (t) t.value = $("p-texto").value;
    pintar();
  }
  function crudo(q, W, H, u) {
    // Lo medido, sin modelo: la línea del terreno con sus puntos.
    var x0 = q.x[0], x1 = q.x[q.x.length - 1], lo = Math.min.apply(null, q.z), hi = Math.max.apply(null, q.z), k = Math.max(1, Math.ceil(q.x.length / 240)), p = [], L = Paisaje.LUGAR.seco;
    for (var i = 0; i < q.x.length; i += k) p.push([(W * (q.x[i] - x0) / (x1 - x0 || 1)).toFixed(1), (H * 0.64 - H * 0.36 * (q.z[i] - lo) / (hi - lo || 1)).toFixed(1)]);
    var d = "M" + p.map(function (z) { return z.join(" "); }).join("L");
    return "<svg viewBox='0 0 " + W.toFixed(1) + " " + H + "' role='img' aria-label='Perfil medido'><rect width='" + W + "' height='" + H + "' fill='" + L.cielo + "'/><path d='" + d + "V" + H + "H0Z' fill='" + L.s1 + "'/><path d='" + d + "' fill='none' stroke='#1c1a3a' stroke-width='" + (u * 0.24) + "' stroke-linejoin='round'/></svg>";
  }
  function pintar() {
    var x = F[abierta], r = x.resultado();
    v.querySelector(".f-res").innerHTML = "<p class='f-tit'>" + r.tit + "</p>" + (r.filas ? "<ul class='f-filas'>" + r.filas.map(function (z) { return "<li><span>" + z[0] + "</span><b>" + z[1] + "<small> " + z[2] + "</small></b></li>"; }).join("") + "</ul>" :
      "<p class='f-valor" + (r.vacio ? " vacio" : String(r.valor).length > 6 ? " largo" : "") + "'>" + (r.vacio ? esc(r.vacio) : r.valor + "<small" + (r.u === "°" ? " class='grado'" : "") + ">" + (r.u === "°" ? "°" : " " + r.u) + "</small>") + "</p>") +
      (r.nota ? "<p class='f-nota'>" + esc(r.nota) + "</p>" : "") + (r.aviso ? "<p class='f-aviso'>" + esc(r.aviso) + "</p>" : "") + (r.avisoHtml ? "<p class='f-aviso'>" + r.avisoHtml + "</p>" : "");
    // Después del resultado, porque su alto define el espacio que le queda al dibujo.
    var caja = v.querySelector(".f-corte"), alto = caja.clientHeight || 330, W = Math.max(300, Math.min(1500, 330 * (caja.clientWidth || 480) / alto)), u = (alto < 250 ? 14 : 19) * 330 / alto, o = x.escena();
    var ej = abierta === "perfil" ? E.ejemploPerfil() : abierta === "pendiente" ? E.ejemploMediciones() : abierta === "edad" ? (E.fuente() === "perfil" ? E.ejemploPerfil() : E.fuente() && E.ejemploMediciones()) : "";
    o.w = W; o.h = 330; o.letra = u; o.lugar = I.lugar(abierta === "tiempo" ? null : E.preset()); o.texto = "Corte del escarpe: la línea discontinua es la forma con que nació";
    caja.innerHTML = (o.crudo ? crudo(o.crudo, W, 330, u) : Paisaje.escena(o).svg) + (ej ? "<span class='f-ej'>Ejemplo, no es un escarpe real</span>" : "");
    caja.classList.toggle("apagado", !!o.apagado);
    v.querySelectorAll(".f-ruta [data-paso]").forEach(function (b) { var hay = F[b.dataset.paso].estado().hay; b.classList.toggle("lista", hay); b.setAttribute("aria-label", F[b.dataset.paso].nombre + (hay ? ", con datos" : "")); });
  }

  // ---------------------------------------------------------------- lo que hace la persona
  function poner(k, x) {
    if (DIRECTO[k]) { E.poner(DIRECTO[k], k === "edad" ? x / 1000 : x); E.guardar(); }
    else { ponerMedida(CAMPO[k], x); E.guardar(); }
  }
  var espera = null;
  v.addEventListener("input", function (ev) {
    var t = ev.target, c = t.closest("[data-control]"), k = c && c.dataset.control;
    if (t.type === "range") {
      var antes = medidas().length, x = dePos(CONTROL[k], +t.value), otro = c.querySelector(".f-num input");
      t.style.setProperty("--p", (t.value / 1000).toFixed(3)); otro.value = numero(x, CONTROL[k]); t.setAttribute("aria-valuetext", otro.value + " " + CONTROL[k].u); c.classList.remove("sin");
      poner(k, x); pintar(); if (medidas().length !== antes) pestanasMedidas();
    } else if (t.classList.contains("f-pega")) {
      E.poner("p-texto", t.value); visto = 0; E.guardar(); pintar();
      clearTimeout(espera); espera = setTimeout(function () { E.alDia(); pintar(); }, 700);
    }
  });
  // Al completar la primera medida aparecen las pestañas, sin tocar el control que se está arrastrando.
  function pestanasMedidas() { v.dataset.pendientes = "1"; }
  v.addEventListener("change", function (ev) {
    var t = ev.target, c = t.closest("[data-control]");
    if (t.type === "range") { if (v.dataset.pendientes) { delete v.dataset.pendientes; armar(); } return; }
    if (c) {
      var k = c.dataset.control, x = E.leer(t.value), z = CONTROL[k];
      if (!(x >= (z.min > 0 ? 1e-6 : 0)) || (z.u === "°" && x >= 89)) { E.aviso("Escribe un número en " + (z.u === "°" ? "grados, menor que 89" : z.u) + "."); return armar(); }
      poner(k, x); return armar();
    }
    if ("pixel" in t.dataset || t.dataset.k) {
      var n = E.leer(t.value), sd = t.dataset.k === "k-2" && $("k-modo").value === "normal";
      if (!isFinite(n) || !(sd ? n >= 0 : n > 0)) { E.aviso(sd ? "La desviación debe ser cero o positiva." : "Debe ser un número mayor que cero."); return armar(); }
      E.poner(t.dataset.k || "d-pixel", n);
      if (t.dataset.k) { E.revisarEdades(); } else { E.visibles(); E.revisarEdades(); E.alDia(); }
      E.guardar(); pintar();
    }
  });
  v.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return; var d = b.dataset;
    if (d.paso) abrir(d.paso);
    else if ("detalle" in d) E.abrirPanel(F[abierta].panel);
    else if ("archivo" in d) $("p-archivo").click();
    else if ("vaciar" in d) { E.poner("p-texto", ""); visto = 0; E.guardar(); armar(); }
    else if (d.ver) { visto = +d.ver; armar(); }
    else if (d.origen) { E.poner("d-origen", d.origen); E.visibles(); E.revisarEdades(); E.guardar(); armar(); E.alDia(); }
    else if (d.medida) { borrador = null; elegida = +d.medida; armar(); }
    else if ("otra" in d) {
      if (E.ejemploMediciones()) {
        if (!window.confirm("¿Quitar las medidas de ejemplo para empezar con las tuyas?")) return E.aviso("Se conservan las medidas de ejemplo.");
        E.poner("s-texto", ""); E.guardar();
      }
      borrador = { dosA: null, th: null, bg: null }; armar();
    }
    else if ("quita" in d) { var l = lineas(); l.splice(actual().i, 1); E.poner("s-texto", l.join("\n")); borrador = null; elegida = 0; E.revisarEdades(); E.guardar(); armar(); }
    else if (d.clima) { E.ponerPreset(d.clima); armar(); }
    else if (d.fuente) { E.poner("t-fuente", d.fuente); E.guardar(); armar(); }
  });
  window.addEventListener("resize", function () { if (document.body.dataset.vista === "ficha" && abierta) pintar(); });
  document.addEventListener("progreso", function () { var w = document.body.dataset.vista; if (w === "ficha" && (abierta === "perfil" || abierta === "edad")) pintar(); });
  document.addEventListener("ajuste", function () {
    var w = document.body.dataset.vista; if (w === "inicio") inicio(); if (w !== "ficha") return;
    // Si está escribiendo en el cuadro, no se rehace para no perder el cursor.
    if (document.activeElement && document.activeElement.classList.contains("f-pega")) pintar(); else if (abierta === "perfil" || abierta === "edad") armar();
  });
  $("p-archivo").addEventListener("change", function () { visto = 0; });
  document.addEventListener("archivo", function () { if (document.body.dataset.vista === "ficha") armar(); E.alDia(); });

  // ---------------------------------------------------------------- inicio
  function arte(k) {
    var W = 380, H = 200, base = { w: W, h: H, letra: 13, b: 0.05, c: T33, a: 1.5 }, o;
    if (k === "perfil") { o = base; o.kt = 5; }
    if (k === "pendiente") { o = base; o.kt = 9; o.angulo = " "; o.salto = " "; }
    if (k === "clima") { o = base; o.kt = 16; o.lugar = E.preset() ? I.lugar(E.preset()) : "humedo"; }
    if (k === "edad") { o = base; o.kt = 28; o.original = true; }
    if (k === "tiempo") { o = base; o.kt = 60; o.original = true; }
    o.ancho = 17; o.maxExag = 99;
    var s = Paisaje.escena(o).svg, mas = "";
    if (k === "perfil") { var xs = []; for (var i = 0; i < 9; i++) xs.push(-15 + i * 3.75); var z = D.perfil(xs, { z0: 0, b: 0.05, x0: 0, c: T33, eventos: [{ a: 1.5, kt: 5 }] }), ext = D.perfil([-17, 17], { z0: 0, b: 0.05, x0: 0, c: T33, eventos: [{ a: 1.5, kt: 5 }] }), ey = (H * 0.39) / (ext[1] - ext[0]);
      mas = xs.map(function (x, j) { var X = (x + 17) / 34 * W, Y = H * 0.465 - z[j] * ey; return "<path d='M" + X.toFixed(1) + " " + Y.toFixed(1) + "v-26' stroke='#1c1a3a' stroke-width='3.5'/><circle cx='" + X.toFixed(1) + "' cy='" + (Y - 30).toFixed(1) + "' r='6' fill='#fff' stroke='#1c1a3a' stroke-width='3.5'/>"; }).join(""); }
    if (k === "edad") mas = "<g transform='translate(318 128)'><circle r='34' fill='#fff' stroke='#1c1a3a' stroke-width='6'/><path d='M0 -19V0L13 9' fill='none' stroke='#1c1a3a' stroke-width='6' stroke-linecap='round' stroke-linejoin='round'/></g>";
    if (k === "tiempo") mas = [2, 14].map(function (kt) { var xs = [], j; for (j = 0; j <= 80; j++) xs.push(-17 + 34 * j / 80); var p = { z0: 0, b: 0.05, x0: 0, c: T33, eventos: [{ a: 1.5, kt: kt }] }, z = D.perfil(xs, p), q = D.perfil(xs, { z0: 0, b: 0.05, x0: 0, c: T33, eventos: [{ a: 1.5, kt: 60 }] }), r = D.perfil(xs, { z0: 0, b: 0.05, x0: 0, c: T33, eventos: [{ a: 1.5, kt: 0 }] }), lo = Math.min(q[0], r[0]), hi = Math.max(q[80], r[80]), ey = H * 0.39 / (hi - lo); return "<path d='M" + xs.map(function (x, i) { return ((x + 17) / 34 * W).toFixed(1) + " " + (H * 0.465 - (z[i] - (hi + lo) / 2) * ey).toFixed(1); }).join("L") + "' fill='none' stroke='#fff' stroke-width='4' opacity='.9'/>"; }).join("");
    return s.replace(/ role='img' aria-label='[^']*'/, " preserveAspectRatio='xMidYMid slice' aria-hidden='true'").replace("</svg>", mas + "</svg>");
  }
  function inicio() {
    $("fichas").innerHTML = ORDEN.map(function (k) {
      var x = F[k], e = x.estado(), fuente = k === "edad" ? E.fuente() : k;
      var ejemplo = fuente === "perfil" ? E.ejemploPerfil() : fuente === "pendiente" && E.ejemploMediciones();
      return "<button type='button' class='ficha" + (e.hay ? " lista" : e.parcial ? " parcial" : "") + "' data-ficha='" + k + "' style='--tono:" + I.COLOR[k] + "'><span class='ficha-nombre'>" + x.nombre + "</span><span class='ficha-da'>" + (ejemplo ? "Ejemplo · " : "") + (e.hay || e.parcial ? esc(e.texto) : x.da) + "</span>" + arte(k) + "</button>";
    }).join("");
    var n = ["e-lugar", "e-autor", "e-fecha", "e-notas"].filter(function (id) { return $(id).value.trim(); }).length; $("e-mas").querySelector("summary").textContent = "Más datos" + (n ? " (" + n + ")" : "");
    var c = DATOS.filter(function (k) { return F[k].estado().hay; }).length, b = $("ini-informe"), con = I.hayDatos();
    b.classList.toggle("con", con);
    b.innerHTML = con ? "<p><b>" + c + " de 4</b> con datos</p><button type='button' class='boton claro' data-informe>Ver el informe</button>" : "<p>Tu informe se arma con lo que pongas.</p>";
  }
  document.addEventListener("vista", function (ev) { if (ev.detail === "inicio") { inicio(); E.alDia(); } });
  $("fichas").addEventListener("click", function (ev) { var b = ev.target.closest("[data-ficha]"); if (b) abrir(b.dataset.ficha); });
  $("ini-informe").addEventListener("click", function (ev) { if (ev.target.closest("[data-informe]")) I.abrir(); });
  $("v-inicio").addEventListener("click", function () { E.vista("inicio", "inicio"); });
  document.querySelectorAll("[data-menos]").forEach(function (b) { b.addEventListener("click", function () { abrir(b.dataset.menos); }); });
  document.querySelector(".ini-pie").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-hacer]"); if (!b) return;
    if (b.dataset.hacer === "ejemplo") { E.abrirEjemplo(); inicio(); window.scrollTo(0, 0); } else E.abrirPanel(b.dataset.hacer === "metodo" ? "metodologia" : "ajuste");
  });
  window.Fichas = { abrir: abrir, existe: function (k) { return F.hasOwnProperty(k); }, lista: ORDEN, datos: function (k) { return F[k]; } };
})();
