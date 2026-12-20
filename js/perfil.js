/* Lectura de perfiles topográficos desde texto (CSV, TSV, punto y coma o espacios).
   Acepta: distancia y elevación; perfil, distancia y elevación; x, y, z en metros;
   longitud, latitud y elevación (se proyectan sobre la recta que mejor los ajusta). */
(function (root) {
  "use strict";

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
      else if (linea.indexOf(",") >= 0) sep = ",";
      else sep = " ";
    }
    var partes = sep === " " ? linea.trim().split(/\s+/) : linea.split(sep).map(function (p) { return p.trim(); });
    return { partes: partes, sep: sep };
  }
  function numero(t, sep) {
    if (t === undefined || t === "") return NaN;
    if (sep !== "," && /^-?\d+,\d+$/.test(t)) t = t.replace(",", "."); // coma decimal
    var v = Number(t);
    return v;
  }

  // Devuelve {perfiles: [{id, x, z, nota}], avisos: []}
  function leer(texto) {
    var avisos = [];
    var lineas = String(texto || "").replace(/\r/g, "").split("\n").map(function (l) { return l.replace(/#.*$/, "").trim(); }).filter(function (l) { return l.length; });
    if (!lineas.length) return { perfiles: [], avisos: ["No hay datos."] };
    var primera = separar(lineas[0], "auto"), sep = primera.sep;
    var cab = null, inicio = 0;
    if (primera.partes.some(function (p) { return isNaN(numero(p, sep)); })) { cab = primera.partes; inicio = 1; }
    var filas = [];
    for (var i = inicio; i < lineas.length; i++) {
      var p = separar(lineas[i], sep).partes.map(function (t) { return numero(t, sep); });
      if (p.every(function (v) { return isFinite(v); })) filas.push(p);
      else avisos.push("Se omitió la línea " + (i + 1) + ": «" + lineas[i].slice(0, 40) + "».");
    }
    if (!filas.length) return { perfiles: [], avisos: avisos.concat(["No encontré filas numéricas."]) };
    var nc = Math.min.apply(null, filas.map(function (f) { return f.length; }));
    var col = { perfil: -1, dist: -1, elev: -1, lon: -1, lat: -1, x: -1, y: -1 };
    if (cab) {
      cab.forEach(function (n, k) {
        n = n.replace(/[()\[\]]/g, "").replace(/\s+/g, "_");
        for (var key in NOMBRES) if (col[key] < 0 && NOMBRES[key].test(n)) { col[key] = k; break; }
      });
    }
    if (col.elev < 0) {
      // sin cabecera reconocible: deducir por el número de columnas
      if (nc === 2) { col.dist = 0; col.elev = 1; }
      else if (nc === 3) {
        if (pareceId(filas, 0)) { col.perfil = 0; col.dist = 1; col.elev = 2; }
        else if (pareceGeo(filas, 0, 1)) { col.lon = 0; col.lat = 1; col.elev = 2; }
        else { col.x = 0; col.y = 1; col.elev = 2; }
      } else if (nc >= 4) {
        col.perfil = 0;
        if (pareceGeo(filas, 1, 2)) { col.lon = 1; col.lat = 2; } else { col.x = 1; col.y = 2; }
        col.elev = 3;
      } else return { perfiles: [], avisos: avisos.concat(["Hacen falta al menos dos columnas: distancia y elevación."]) };
    }
    // agrupar por perfil
    var grupos = {}, orden = [];
    filas.forEach(function (f) {
      var id = col.perfil >= 0 ? String(f[col.perfil]) : "1";
      if (!grupos[id]) { grupos[id] = []; orden.push(id); }
      grupos[id].push(f);
    });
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

  var API = { leer: leer, proyectar: proyectar, proyectarGeo: proyectarGeo, recortar: recortar, invertir: invertir, espaciado: espaciado };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.Perfil = API;
})(this);
