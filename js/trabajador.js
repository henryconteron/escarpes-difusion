/* Trabajador: hace los ajustes fuera del hilo de la página para que no se congele. */
/* global importScripts, Ajuste */
// Con la misma huella («?v=») con que se pidió este archivo.
importScripts("difusion.js" + self.location.search, "ajuste.js" + self.location.search);
self.onmessage = function (ev) {
  var id = ev.data.id;
  try {
    var out = Ajuste.calcularTodo(ev.data, function (f) { self.postMessage({ id: id, progreso: f }); });
    self.postMessage({ id: id, resultado: out });
  } catch (e) {
    self.postMessage({ id: id, error: String(e && e.message || e) });
  }
};
