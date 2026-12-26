/* Gráficos SVG sin dependencias, con el estilo de las otras herramientas.
   Los colores vienen de clases CSS (modo claro y oscuro); al exportar se copian como estilos. */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var ANCHO_MAX = 720;
  var MARGEN = { izq: 66, der: 18, arr: 16, aba: 46 };

  function el(tag, attrs, padre, texto) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (texto !== undefined) e.textContent = texto;
    if (padre) padre.appendChild(e);
    return e;
  }
  function pasoBonito(rango, n) {
    var bruto = rango / n, mag = Math.pow(10, Math.floor(Math.log10(bruto))), r = bruto / mag;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  }
  function marcas(d0, d1, n) {
    var p = pasoBonito(d1 - d0, n || 6), out = [];
    for (var v = Math.ceil(d0 / p) * p; v <= d1 + p * 1e-9; v += p) out.push(Math.abs(v) < p * 1e-9 ? 0 : v);
    return out;
  }
  function marcasLog(d0, d1, corto) {
    var out = [], e0 = Math.floor(Math.log10(d0)), e1 = Math.ceil(Math.log10(d1));
    var dec = e1 - e0, mult = corto && dec > 2 ? [1] : dec <= 2 ? [1, 2, 5] : (dec <= 4 ? [1, 3] : [1]);
    for (var e = e0; e <= e1; e++) mult.forEach(function (m) { var v = m * Math.pow(10, e); if (v >= d0 * 0.999 && v <= d1 * 1.001) out.push(v); });
    return out;
  }
  function fmt(v) {
    var a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 1e5 || a < 1e-3) return v.toExponential(0).replace("e+", "e");
    if (a >= 100) return String(Math.round(v));
    if (a >= 1) return String(+v.toFixed(2));
    return String(+v.toPrecision(2));
  }
  function extremos(vals, margen) {
    var v = vals.filter(function (x) { return isFinite(x); });
    if (!v.length) return [0, 1];
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    if (hi === lo) { lo -= 0.5; hi += 0.5; }
    var m = (hi - lo) * (margen === undefined ? 0.06 : margen);
    return [lo - m, hi + m];
  }

  /* opc: {titulo, alto, logX, etqX, etqY, limX, limY, series:[{tipo, x, y, clase, texto, r}],
           lineasH:[{y, clase, texto}], lineasV:[{x, clase, texto}], bandas:[{x0, x1, clase}],
           leyenda: "arriba-izq" | "arriba-der" | "abajo-der" | false, notaEsquina } */
  function grafico(cont, opc) {
    cont.innerHTML = ""; cont.graficoOpc = opc;
    // En pantallas angostas el dibujo es más angosto, no más chico: así las letras se leen.
    var ANCHO = opc.ancho || Math.max(330, Math.min(ANCHO_MAX, cont.clientWidth || ANCHO_MAX)), corto = ANCHO < 520, M = corto ? { izq: 54, der: 10, arr: 14, aba: 46 } : MARGEN;
    var alto = opc.alto || 340;
    var svg = el("svg", { viewBox: "0 0 " + ANCHO + " " + alto, role: "img", class: "grafico", preserveAspectRatio: "xMidYMid meet", xmlns: NS }, cont);
    if (opc.titulo) el("title", {}, svg, opc.titulo);
    var L = { x0: M.izq, x1: ANCHO - M.der, y0: alto - M.aba, y1: M.arr };
    var xs = [], ys = [];
    (opc.series || []).forEach(function (s) { xs = xs.concat(Array.from(s.x)); ys = ys.concat(Array.from(s.y)); });
    var ex = opc.limX || (opc.logX ? [Math.min.apply(null, xs.filter(function (v) { return v > 0; })), Math.max.apply(null, xs)] : extremos(xs, 0.02));
    var ey = opc.limY || extremos(ys);
    var tx = opc.logX ? function (v) { return Math.log10(v); } : function (v) { return v; };
    var a0 = tx(ex[0]), a1 = tx(ex[1]);
    function sx(v) { return L.x0 + (tx(v) - a0) / (a1 - a0) * (L.x1 - L.x0); }
    function sy(v) { return L.y0 + (v - ey[0]) / (ey[1] - ey[0]) * (L.y1 - L.y0); }
    // ejes
    var g = el("g", {}, svg);
    (opc.logX ? marcasLog(ex[0], ex[1], corto) : marcas(ex[0], ex[1], corto ? 4 : 8)).forEach(function (v) {
      var x = sx(v);
      el("line", { x1: x, x2: x, y1: L.y0, y2: L.y1, class: "rejilla" }, g);
      el("text", { x: x, y: L.y0 + 16, "text-anchor": "middle", class: "etiqueta" }, g, fmt(v));
    });
    marcas(ey[0], ey[1], 6).forEach(function (v) {
      var y = sy(v);
      el("line", { x1: L.x0, x2: L.x1, y1: y, y2: y, class: "rejilla" }, g);
      el("text", { x: L.x0 - 6, y: y + 4, "text-anchor": "end", class: "etiqueta" }, g, fmt(v));
    });
    if (opc.etqX) el("text", { x: (L.x0 + L.x1) / 2, y: alto - 8, "text-anchor": "middle", class: "etiqueta" }, g, opc.etqX);
    if (opc.etqY) el("text", { x: 14, y: (L.y0 + L.y1) / 2, transform: "rotate(-90 14 " + (L.y0 + L.y1) / 2 + ")", "text-anchor": "middle", class: "etiqueta" }, g, opc.etqY);
    var clip = "c" + Math.random().toString(36).slice(2);
    var cp = el("clipPath", { id: clip }, el("defs", {}, svg));
    el("rect", { x: L.x0, y: L.y1, width: L.x1 - L.x0, height: L.y0 - L.y1 }, cp);
    var area = el("g", { "clip-path": "url(#" + clip + ")" }, svg);
    (opc.bandas || []).forEach(function (b) {
      var x0 = sx(b.x0), x1 = sx(b.x1);
      el("rect", { x: Math.min(x0, x1), y: L.y1, width: Math.abs(x1 - x0), height: L.y0 - L.y1, class: "franja " + (b.clase || "") }, area);
    });
    (opc.lineasH || []).forEach(function (h) {
      el("line", { x1: L.x0, x2: L.x1, y1: sy(h.y), y2: sy(h.y), class: "guia " + (h.clase || "") }, area);
      if (h.texto) el("text", { x: L.x1 - 4, y: sy(h.y) - 4, "text-anchor": "end", class: "etiqueta chica" }, area, h.texto);
    });
    (opc.lineasV || []).forEach(function (h) {
      el("line", { x1: sx(h.x), x2: sx(h.x), y1: L.y0, y2: L.y1, class: "guia " + (h.clase || "") }, area);
      if (h.texto) el("text", { x: sx(h.x) + 4, y: L.y1 + 12, class: "etiqueta chica" }, area, h.texto);
    });
    (opc.series || []).forEach(function (s) {
      var i;
      if (s.tipo === "puntos") {
        var gp = el("g", { class: "puntos " + (s.clase || "") }, area);
        for (i = 0; i < s.x.length; i++) if (isFinite(s.y[i])) el("circle", { cx: sx(s.x[i]).toFixed(1), cy: sy(s.y[i]).toFixed(1), r: s.r || 2.6 }, gp);
      } else if (s.tipo === "barras") {
        var gb = el("g", { class: "barras " + (s.clase || "") }, area), ancho = s.ancho;
        for (i = 0; i < s.x.length; i++) {
          var xa = sx(s.x[i] - ancho / 2), xb = sx(s.x[i] + ancho / 2);
          el("rect", { x: xa, y: sy(s.y[i]), width: Math.max(0.5, xb - xa - 0.5), height: Math.max(0, sy(0) - sy(s.y[i])) }, gb);
        }
      } else {
        var d = "";
        for (i = 0; i < s.x.length; i++) if (isFinite(s.y[i]) && (!opc.logX || s.x[i] > 0)) d += (d ? "L" : "M") + sx(s.x[i]).toFixed(1) + "," + sy(s.y[i]).toFixed(1);
        el("path", { d: d, class: "linea " + (s.clase || ""), fill: "none" }, area);
      }
    });
    el("rect", { x: L.x0, y: L.y1, width: L.x1 - L.x0, height: L.y0 - L.y1, class: "marco", fill: "none" }, svg);
    var items = (opc.series || []).filter(function (s) { return s.texto; });
    if (opc.leyenda !== false && items.length) leyenda(svg, L, items, opc.leyenda || "arriba-izq");
    if (opc.notaEsquina) el("text", { x: L.x1 - 6, y: L.y0 - 8, "text-anchor": "end", class: "etiqueta chica" }, svg, opc.notaEsquina);
    return { svg: svg, sx: sx, sy: sy };
  }

  function leyenda(svg, L, items, pos) {
    var anchoTxt = Math.max.apply(null, items.map(function (it) { return it.texto.length; })) * 6.6 + 44;
    var alto = items.length * 18 + 8;
    var x = pos.indexOf("der") >= 0 ? L.x1 - anchoTxt - 6 : L.x0 + 10;
    var y = pos.indexOf("abajo") >= 0 ? L.y0 - alto - 6 : L.y1 + 8;
    var g = el("g", {}, svg);
    el("rect", { x: x - 4, y: y - 2, width: anchoTxt, height: alto, rx: 6, class: "fondo-leyenda" }, g);
    items.forEach(function (it, i) {
      var yy = y + 12 + i * 18;
      if (it.tipo === "puntos") el("circle", { cx: x + 14, cy: yy - 4, r: 3, class: "puntos " + it.clase }, g);
      else if (it.tipo === "barras") el("rect", { x: x + 6, y: yy - 9, width: 16, height: 10, class: "barras " + it.clase }, g);
      else el("line", { x1: x + 2, x2: x + 26, y1: yy - 4, y2: yy - 4, class: "linea " + it.clase }, g);
      el("text", { x: x + 32, y: yy, class: "etiqueta" }, g, it.texto);
    });
  }

  // ---- exportación: copia los estilos calculados como atributos para que el archivo se vea igual
  var PROPS = ["fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "fill-opacity", "stroke-opacity", "font-size", "font-family", "font-weight"];
  function conEstilos(svg) {
    var copia = svg.cloneNode(true);
    var orig = svg.querySelectorAll("*"), dest = copia.querySelectorAll("*");
    for (var i = 0; i < orig.length; i++) {
      var cs = getComputedStyle(orig[i]), st = "";
      PROPS.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) st += p + ":" + v + ";"; });
      dest[i].setAttribute("style", st);
    }
    var fondo = getComputedStyle(document.body).getPropertyValue("--panel") || "#fff";
    var r = document.createElementNS(NS, "rect");
    r.setAttribute("width", "100%"); r.setAttribute("height", "100%"); r.setAttribute("fill", fondo.trim() || "#fff");
    copia.insertBefore(r, copia.firstChild);
    copia.setAttribute("xmlns", NS);
    return copia;
  }
  function svgTexto(svg) { return new XMLSerializer().serializeToString(conEstilos(svg)); }
  function aPNG(svg, escala, listo) {
    var vb = svg.viewBox.baseVal, w = vb.width * escala, h = vb.height * escala;
    var img = new Image(), url = URL.createObjectURL(new Blob([svgTexto(svg)], { type: "image/svg+xml" }));
    img.onload = function () {
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob(listo, "image/png");
    };
    img.src = url;
  }

  // Los que ya están dibujados, al ancho actual de su caja.
  function redibujar() { document.querySelectorAll(".grafico-cont").forEach(function (c) { if (c.graficoOpc && c.clientWidth && c.firstChild) grafico(c, c.graficoOpc); }); }
  // Para exportar: siempre al ancho completo, se vea como se vea en la pantalla.
  function completo(cont) {
    if (!cont.graficoOpc || !cont.firstChild) return null;
    var opc = Object.assign({}, cont.graficoOpc, { ancho: ANCHO_MAX }), caja = document.createElement("div");
    caja.style.cssText = "position:absolute;left:-9999px;width:" + ANCHO_MAX + "px"; document.body.appendChild(caja);
    var svg = grafico(caja, opc).svg; setTimeout(function () { caja.remove(); }, 0); return svg;
  }

  root.Graficos = { redibujar: redibujar, completo: completo, grafico: grafico, svgTexto: svgTexto, aPNG: aPNG, fmt: fmt };
})(this);
