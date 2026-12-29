/* Lectura de perfiles topográficos desde texto (CSV, TSV, punto y coma o espacios).
   Acepta: distancia y elevación; perfil, distancia y elevación; x, y, z en metros;
   longitud, latitud y elevación (se proyectan sobre la recta que mejor los ajusta). */
(function (root) {
  "use strict";
  var N = (typeof module !== "undefined" && module.exports) ? require("../vendor/nucleo/nucleo.js") : root.Nucleo;

  var NOMBRES = {
    perfil: /^(perfil|profile|id|linea|línea|transecto)$/i,
    dist: /^(distancia|dist|distance|d|s|x_?perfil|station|estacion|estación|progresiva)(_?m)?$/i,
    elev: /^(elevaci[oó]n|elev|altura|alt|cota|z|h|elevation|height)(_?m)?$/i,
    lon: /^(lon|long|longitud|longitude|lng)$/i,
    lat: /^(lat|latitud|latitude)$/i,
    x: /^(x|este|easting|e|utm_?e)(_?m)?$/i,
    y: /^(y|norte|northing|n|utm_?n)(_?m)?$/i
  };

  function separar(linea, sep) {
    if (sep === "auto") {
      if (linea.indexOf("\t") >= 0) sep = "\t";
      else if (linea.indexOf(";") >= 0) sep = ";";
      else if (linea.indexOf(",") >= 0 && !(/^\S+\s+\S+/.test(linea) && linea.split(/\s+/).every(function (t) {
        return !/,$/.test(t) && isFinite(N.numero(t));
      }))) sep = ",";
      else sep = " ";
    }
    var partes = sep === " " ? linea.trim().split(/\s+/) : linea.split(sep).map(function (p) { return p.trim(); });
    return { partes: partes, sep: sep };
  }
  function numero(t, sep) {
    if (t === undefined || t === "") return NaN;
    if (sep !== "," && /^-?\d+,\d+$/.test(t)) t = t.replace(",", "."); // coma decimal
    return N.numero(t);
  }

  function esNombre(t) {
    t = t.replace(/[()\[\]]/g, "").replace(/\s+/g, "_");
    return Object.keys(NOMBRES).some(function (k) { return NOMBRES[k].test(t); });
  }
  // Largo de fila más repetido: una fila corta o con una nota de más no cambia las columnas de las demás.
  function largoComun(filas) {
    var n = {}, mejor = 0;
    filas.forEach(function (f) { n[f.length] = (n[f.length] || 0) + 1; });
    Object.keys(n).forEach(function (k) { if (!mejor || n[k] > n[mejor]) mejor = +k; });
    return mejor;
  }

  // Devuelve {perfiles: [{id, x, z, nota}], avisos: []}
  function leer(texto) {
    var avisos = [];
    var numeros = [];
    var lineas = String(texto || "").replace(/^\uFEFF/, "").split(/\r\n?|\n/).map(function (l) {
      return l.replace(/#.*$/, "").replace(/^ +| +$/g, "");
    }).filter(function (l, i) { if (!l.trim()) return false; numeros.push(i + 1); return true; });
    if (!lineas.length) return { perfiles: [], avisos: ["No hay datos."] };
    // Las gráficas y el ajuste requieren el perfil completo, nunca una muestra truncada.
    if (lineas.length > 100001) return { perfiles: [], avisos: ["Hay más de 100 000 filas. Recorta el archivo al tramo del escarpe."] };
    var sep = separar(lineas[0], "auto").sep;
    // Las celdas vacías del final (separador sobrante, columnas en blanco de Excel) no cuentan.
    var celdas = lineas.map(function (l) {
      var p = separar(l, sep).partes;
      p = p.map(function (s) { return /^"[^"]*"$/.test(s) ? s.slice(1, -1) : s; });
      while (p.length > 1 && p[p.length - 1] === "") p.pop();
      return p;
    });
    // Es cabecera si tiene texto, salvo que ese texto sea solo el nombre del perfil («P1, 0, 102.3»).
    var texto0 = [];
    celdas[0].forEach(function (c, k) { if (isNaN(numero(c, sep))) texto0.push(k); });
    var hayCab = texto0.length > 0 && !(texto0.length === 1 && texto0[0] === 0 && celdas[0].length >= 3 && celdas[0][0] !== "");
    var cab = hayCab ? celdas[0] : null, inicio = hayCab ? 1 : 0;
    var col = { perfil: -1, dist: -1, elev: -1, lon: -1, lat: -1, x: -1, y: -1 };
    if (cab) {
      cab.forEach(function (n, k) {
        n = n.replace(/[()\[\]]/g, "").replace(/\s+/g, "_");
        for (var key in NOMBRES) if (col[key] < 0 && NOMBRES[key].test(n)) { col[key] = k; break; }
      });
    }
    var cuerpo = celdas.slice(inicio);
    var reconocida = cab && cab.some(esNombre);
    if (cab && !reconocida) {
      if (cab.every(function (t) { return !isFinite(numero(t, sep)); })) {
        return { perfiles: [], avisos: ["Cabecera desconocida. Usa distancia y elevación en metros, o x, y, z o longitud, latitud, elevación."] };
      }
      avisos.push("Se omitió la línea " + numeros[0] + " por falta de números.");
    }
    if (reconocida) {
      if (col.elev < 0 || !(col.dist >= 0 || (col.lon >= 0 && col.lat >= 0) || col.x >= 0)) {
        return { perfiles: [], avisos: ["Falta distancia o elevación en metros, o un par completo de coordenadas. Comprueba las unidades de la cabecera."] };
      }
      if (col.dist < 0 && col.x >= 0 && col.y < 0 && col.lon < 0) {
        col.dist = col.x;
        avisos.push("Se usa x como distancia en metros.");
      }
      if (col.dist < 0 && ((col.lon >= 0) !== (col.lat >= 0))) return { perfiles: [], avisos: ["Se necesitan longitud y latitud juntas."] };
    }
    if (col.elev < 0) {
      // sin cabecera reconocible: deducir por el número de columnas
      var idTexto = cuerpo.length > 0 && cuerpo.filter(function (f) { return f.length >= 3 && f[0] !== "" && isNaN(numero(f[0], sep)); }).length > cuerpo.length / 2;
      var numericas = cuerpo.map(function (f) { return f.map(function (t) { return numero(t, sep); }); })
        .filter(function (f) { return (idTexto ? f.slice(1) : f).every(function (v) { return isFinite(v); }); });
      if (!numericas.length) return { perfiles: [], avisos: ["No encontré filas numéricas."] };
      var nc = largoComun(numericas);
      if (cuerpo.some(function (f) { return f.length > nc; })) avisos.push("Se usan las primeras " + nc + " columnas. Hay filas más largas. Comprueba el separador.");
      numericas = numericas.filter(function (f) { return f.length >= nc; });
      if (nc === 2) { col.dist = 0; col.elev = 1; }
      else if (nc === 3) {
        if (idTexto || pareceId(numericas, 0)) { col.perfil = 0; col.dist = 1; col.elev = 2; }
        else if (pareceGeo(numericas, 0, 1)) { col.lon = 0; col.lat = 1; col.elev = 2; }
        else { col.x = 0; col.y = 1; col.elev = 2; }
      } else if (nc >= 4) {
        col.perfil = 0;
        if (pareceGeo(numericas, 1, 2)) { col.lon = 1; col.lat = 2; } else { col.x = 1; col.y = 2; }
        col.elev = 3;
      } else return { perfiles: [], avisos: ["Hacen falta al menos dos columnas: distancia y elevación."] };
      if (nc >= 3) avisos.push("Sin cabecera se interpretó " + (col.perfil >= 0 ? "identificador, " : "") +
        (col.dist >= 0 ? "distancia y elevación en metros." : col.lon >= 0 ? "longitud, latitud y elevación." : "x, y, z en metros.") + " Añade una cabecera si no corresponde.");
    }
    if (!cab && sep === "," && lineas.some(function (l) { return /^[+-]?\d{1,3}\.\d{3},\d+$/.test(l); })) {
      return { perfiles: [], avisos: ["Una cifra con miles y coma decimal se confunde con dos columnas. Usa una cabecera o separa distancia y elevación con punto y coma."] };
    }
    // Solo tienen que ser números las columnas que se usan; el nombre del perfil puede ser texto.
    var usadas = [col.elev].concat(col.dist >= 0 ? [col.dist] : col.lon >= 0 ? [col.lon, col.lat] : col.x >= 0 ? [col.x, col.y] : []).filter(function (k) { return k >= 0; });
    var grupos = Object.create(null), orden = [], omitidas = [], miles = false, extras = false;
    cuerpo.forEach(function (c, i) {
      var f = c.map(function (t) { return numero(t, sep); });
      if (reconocida && c.length > cab.length) { omitidas.push(i); return; }
      if (reconocida && sep === "," && f.some(function (v, k) { return isFinite(v) && k !== col.perfil && !usadas.includes(k); })) extras = true;
      if (col.dist < 0 && col.lon >= 0 && (Math.abs(f[col.lon]) > 180 || Math.abs(f[col.lat]) > 90)) {
        if (!omitidas.length) avisos.push("Coordenadas fuera de rango. Usa longitud de −180 a 180 y latitud de −90 a 90 grados.");
        omitidas.push(i); return;
      }
      if (!usadas.every(function (k) { return isFinite(f[k]); }) || (col.perfil >= 0 && !c[col.perfil])) { omitidas.push(i); return; }
      if (usadas.some(function (k) { return N.pareceMiles(c[k]); })) miles = true;
      var id = col.perfil < 0 ? "1" : c[col.perfil];
      if (!grupos[id]) { grupos[id] = []; orden.push(id); }
      grupos[id].push(f);
    });
    omitidas.slice(0, 5).forEach(function (i) { avisos.push("Se omitió la línea " + numeros[i + inicio] + " por sus columnas o valores: «" + lineas[i + inicio].slice(0, 40) + "»."); });
    if (miles) avisos.push("Se interpretan tres cifras tras el separador como decimales (1.200 = 1,2). Escribe los miles sin separador.");
    if (extras) avisos.push("Hay números en columnas que no se usan. La coma separa columnas. Si es decimal, usa punto y coma entre campos.");
    if (omitidas.length > 5) avisos.push("Se omitieron " + omitidas.length + " líneas en total por falta de números.");
    if (!orden.length) return { perfiles: [], avisos: avisos.concat(["No encontré filas numéricas."]) };
    var perfiles = orden.map(function (id) {
      var fs = grupos[id], x, z = fs.map(function (f) { return f[col.elev]; }), nota = "";
      if (col.dist >= 0) x = fs.map(function (f) { return f[col.dist]; });
      else if (col.lon >= 0) {
        var proy = proyectarGeo(fs.map(function (f) { return f[col.lon]; }), fs.map(function (f) { return f[col.lat]; }));
        x = proy.s; nota = proy.nota;
      } else if (col.x >= 0) {
        var pr = proyectar(fs.map(function (f) { return f[col.x]; }), fs.map(function (f) { return f[col.y]; }));
        x = pr.s; nota = pr.nota;
      } else { x = z.map(function (_, k) { return k; }); nota = "Sin columna de distancia: uso el número de fila."; }
      return limpiar(id, x, z, nota);
    });
    return { perfiles: perfiles, avisos: avisos };
  }

  function pareceId(filas, k) {
    var vals = filas.map(function (f) { return f[k]; });
    var enteros = vals.every(function (v) { return Math.abs(v - Math.round(v)) < 1e-9; });
    var distintos = {}; vals.forEach(function (v) { distintos[v] = 1; });
    return enteros && Object.keys(distintos).length <= Math.max(1, vals.length / 5);
  }
  function pareceGeo(filas, kLon, kLat) {
    var lon = filas.map(function (f) { return f[kLon]; }), lat = filas.map(function (f) { return f[kLat]; });
    var rLon = Math.max.apply(null, lon) - Math.min.apply(null, lon), rLat = Math.max.apply(null, lat) - Math.min.apply(null, lat);
    return lon.every(function (v) { return Math.abs(v) <= 180; }) && lat.every(function (v) { return Math.abs(v) <= 90; }) && rLon < 0.2 && rLat < 0.2;
  }

  // Proyección sobre la recta de mínimos cuadrados ortogonales (componente principal).
  function proyectar(xs, ys) {
    var n = xs.length, mx = 0, my = 0, i;
    for (i = 0; i < n; i++) { mx += xs[i] / n; my += ys[i] / n; }
    var sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < n; i++) { var dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    var ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(ang), uy = Math.sin(ang);
    var s = [], dmax = 0;
    for (i = 0; i < n; i++) {
      var ex = xs[i] - mx, ey = ys[i] - my;
      s.push(ex * ux + ey * uy);
      dmax = Math.max(dmax, Math.abs(-ex * uy + ey * ux));
    }
    // que la distancia crezca desde el primer punto
    if (s[n - 1] < s[0]) s = s.map(function (v) { return -v; });
    var s0 = Math.min.apply(null, s);
    s = s.map(function (v) { return v - s0; });
    return { s: s, nota: "Puntos proyectados sobre la recta que mejor los ajusta; el más alejado de ella está a " + dmax.toFixed(1) + " m." };
  }
  function proyectarGeo(lon, lat) {
    var n = lon.length, lat0 = lat.reduce(function (a, b) { return a + b; }, 0) / n, lon0 = lon.reduce(function (a, b) { return a + b; }, 0) / n;
    var R = 6371008.8, k = Math.PI / 180;
    var x = lon.map(function (v) { return (v - lon0) * k * R * Math.cos(lat0 * k); });
    var y = lat.map(function (v) { return (v - lat0) * k * R; });
    return proyectar(x, y);
  }

  function limpiar(id, x, z, nota) {
    var pares = [];
    for (var i = 0; i < x.length; i++) if (isFinite(x[i]) && isFinite(z[i])) pares.push([x[i], z[i]]);
    pares.sort(function (a, b) { return a[0] - b[0]; });
    // promediar distancias repetidas
    var X = [], Z = [], rep = 0;
    for (i = 0; i < pares.length; i++) {
      if (X.length && Math.abs(pares[i][0] - X[X.length - 1]) < 1e-9) {
        var k = X.length - 1, m = Z[k].n + 1;
        Z[k] = { v: (Z[k].v * Z[k].n + pares[i][1]) / m, n: m }; rep++;
      } else { X.push(pares[i][0]); Z.push({ v: pares[i][1], n: 1 }); }
    }
    if (rep) nota = (nota ? nota + " " : "") + rep + " puntos con la misma distancia se promediaron.";
    return { id: id, x: X, z: Z.map(function (o) { return o.v; }), nota: nota };
  }

  function recortar(p, xmin, xmax) {
    var X = [], Z = [];
    for (var i = 0; i < p.x.length; i++) if ((!isFinite(xmin) || p.x[i] >= xmin) && (!isFinite(xmax) || p.x[i] <= xmax)) { X.push(p.x[i]); Z.push(p.z[i]); }
    return { id: p.id, x: X, z: Z, nota: p.nota };
  }
  function invertir(p) {
    var L = p.x[p.x.length - 1];
    var X = p.x.map(function (v) { return L - v; }).reverse(), Z = p.z.slice().reverse();
    return { id: p.id, x: X, z: Z, nota: p.nota };
  }
  function espaciado(x) {
    var d = [];
    for (var i = 1; i < x.length; i++) d.push(x[i] - x[i - 1]);
    d.sort(function (a, b) { return a - b; });
    return d.length ? d[Math.floor(d.length / 2)] : NaN;
  }

  /* Mediciones «2a (m); θ máx (°); b». Sin b vale 0. Devuelve {datos: [{dosA, th, b}], malas: [línea]}. */
  function leerMediciones(texto) {
    var datos = [], malas = [];
    String(texto || "").split(/\r?\n/).forEach(function (l, i) {
      l = l.replace(/#.*/, "");
      if (!l.trim()) return;
      // No desplazar una celda vacía ni partir una cifra con miles.
      if (/^ *\t/.test(l) || /^[+-]?\d{1,3}(?:\.\d{3})+,\d+(?:e[+-]?\d+)?$/i.test(l.trim())) { malas.push(i + 1); return; }
      var partes = l.trim().split(/\s+/);
      var p = (partes.length > 1 && partes.every(function (t) { return !/,$/.test(t) && isFinite(N.numero(t)); })
        && !/[\t;]/.test(l) ? partes : (N.columnas(l) || [])).map(N.numero);
      if (p.length < 2 || p.length > 3 || !p.every(isFinite) || !p[0] || !(p[1] > 0 && p[1] < 90)) { malas.push(i + 1); return; }
      datos.push({ dosA: Math.abs(p[0]), th: p[1], b: p.length > 2 ? p[2] : 0 });
    });
    return { datos: datos, malas: malas };
  }

  var API = { leer: leer, leerMediciones: leerMediciones, proyectar: proyectar, proyectarGeo: proyectarGeo, recortar: recortar, invertir: invertir, espaciado: espaciado };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.Perfil = API;
})(this);
