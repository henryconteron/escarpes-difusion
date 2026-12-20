/* Trabajador: hace los ajustes fuera del hilo de la página para que no se congele. */
/* global importScripts, Ajuste */
importScripts("difusion.js", "ajuste.js");
self.onmessage = function (ev) {
  var id = ev.data.id;
  try {
    var out = Ajuste.calcularTodo(ev.data, function (f) { self.postMessage({ id: id, progreso: f }); });
    self.postMessage({ id: id, resultado: out });
  } catch (e) {
    self.postMessage({ id: id, error: String(e && e.message || e) });
  }
};
