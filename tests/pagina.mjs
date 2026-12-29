// Prueba de la página completa en Chrome sin ventana. No necesita instalar nada: solo Node 22 y Chrome.
// Uso: node tests/pagina.mjs   (CHROME=/ruta/al/navegador si no lo encuentra)
// Recorre todas las secciones, las fichas y el informe en escritorio y en celular y falla si hay errores de JavaScript, archivos
// propios que no cargan, bloqueos de la política de seguridad o contenido más ancho que la pantalla.
// Los servicios externos (mapas de fondo, USGS…) pueden fallar sin que falle la prueba.
import { createServer } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".geojson": "application/geo+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const servidor = createServer(async (req, res) => {
  let ruta = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\]|\.\.)+/, "");
  if (!ruta || /[/\\]$/.test(ruta)) ruta += "index.html";
  if (ruta === "favicon.ico") { res.writeHead(204); return res.end(); }
  try {
    const datos = await readFile(join(raiz, ruta));
    res.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream" }); res.end(datos);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const base = "http://127.0.0.1:" + servidor.address().port + "/";

const candidatos = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"];
const chrome = candidatos.find((c) => c && existsSync(c));
if (!chrome) { console.error("No encontré Chrome. Indica su ruta en la variable CHROME."); process.exit(2); }
const perfil = await mkdtemp(join(tmpdir(), "pagina-"));
const proceso = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0",
  "--user-data-dir=" + perfil, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const direccion = await new Promise((ok, mal) => {
  let texto = "";
  proceso.stderr.on("data", (d) => { texto += d; const m = /ws:\/\/\S+/.exec(texto); if (m) ok(m[0]); });
  proceso.on("exit", () => mal(new Error("Chrome se cerró al iniciar")));
  setTimeout(() => mal(new Error("Chrome no respondió")), 30000).unref();
});
const ws = new WebSocket(direccion);
await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
let numero = 0; const espera = new Map(), oyentes = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const p = espera.get(m.id); espera.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); }
  else oyentes.forEach((f) => f(m));
};
const pedir = (method, params = {}, sessionId) => new Promise((ok, mal) => { espera.set(++numero, [ok, mal]); ws.send(JSON.stringify({ id: numero, method, params, sessionId })); });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const fallos = []; let pestanas = 0, fichas = 0;
async function revisar(nombre, ancho, alto, movil) {
  const { targetId } = await pedir("Target.createTarget", { url: "about:blank" });
  const { sessionId: s } = await pedir("Target.attachToTarget", { targetId, flatten: true });
  const oir = (m) => {
    if (m.sessionId !== s) return;
    if (m.method === "Runtime.exceptionThrown") { const e = m.params.exceptionDetails; fallos.push(nombre + ": " + (e.exception?.description || e.text).split("\n").slice(0, 2).join(" ")); }
    if (m.method === "Network.responseReceived" && m.params.response.url.startsWith(base) && m.params.response.status >= 400) fallos.push(nombre + ": " + m.params.response.status + " en " + m.params.response.url.slice(base.length));
    if (m.method === "Log.entryAdded" && /Content Security Policy/.test(m.params.entry.text)) fallos.push(nombre + ": " + m.params.entry.text.slice(0, 260));
  };
  oyentes.push(oir);
  for (const d of ["Page", "Runtime", "Network", "Log"]) await pedir(d + ".enable", {}, s);
  await pedir("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: 1, mobile: movil }, s);
  const evaluar = async (expression) => {
    const r = await pedir("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, s);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  // Una pausa fija puede terminar antes de cargar el documento o el trabajador.
  async function esperar(condicion) {
    const hasta = Date.now() + 60000;
    do {
      if (await evaluar(condicion)) return true;
      await pausa(100);
    } while (Date.now() < hasta);
    return false;
  }
  await pedir("Page.navigate", { url: base }, s);
  if (!await esperar("document.readyState === 'complete' && !!window.Escarpes")) throw new Error("La página no terminó de cargar");
  const sobra = () => evaluar("document.documentElement.scrollWidth - document.documentElement.clientWidth");
  if (!(await evaluar("document.title"))) fallos.push(nombre + ": la página no tiene título");
  const botones = "[...document.querySelectorAll('[role=tab], .pestanas button')]", n = await evaluar(botones + ".length");
  for (let i = -1; i < n; i++) {
    let cual = "inicio";
    if (i >= 0) { cual = await evaluar(`(() => { const b = ${botones}[${i}]; b.click(); return b.textContent.trim(); })()`); await pausa(350); pestanas++; }
    const x = await sobra();
    if (x > 1) fallos.push(`${nombre}: «${cual}» se sale ${x} px de la pantalla`);
  }
  // Mismo orden, nombre y color en las fichas y en las secciones completas.
  const mismo = await evaluar(`(() => {
    Escarpes.vista('inicio', 'inicio');
    const t = [...document.querySelectorAll('[data-ficha]')], b = [...document.querySelectorAll('.pestanas button')].slice(0, t.length), hex = (e, v) => getComputedStyle(e).getPropertyValue(v).trim();
    const n = t.map((x) => x.querySelector('.ficha-nombre').textContent + hex(x, '--tono')).join(), m = b.map((x) => x.textContent + hex(x, '--t')).join();
    return t.length === 5 && n === m ? '' : n + ' / ' + m;
  })()`);
  if (mismo) fallos.push(nombre + ": las fichas y las secciones no coinciden: " + mismo);
  // Recorrido desde cero, con toques reales: un dato, informe, perfil, clima, edad, ida y vuelta, «atrás» y textos hostiles.
  const mal = await evaluar(`(async () => {
    const e = (ms) => new Promise((x) => setTimeout(x, ms)), id = (x) => document.getElementById(x), v = id('vista-ficha'), malas = [], X = Escarpes;
    const vista = () => document.body.dataset.vista, res = () => v.querySelector('.f-res').textContent.replace(/\\s+/g, ' ').trim(), hoja = () => id('hoja').textContent;
    const clic = async (s, r) => { const b = (r || document).querySelector(s); if (!b) throw new Error('falta ' + s); b.click(); await e(60); };
    const pon = async (s, x) => { const i = v.querySelector(s); if (!i) throw new Error('falta ' + s); i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); await e(50); };
    const espero = (c, t) => { if (!c) malas.push(t); };
    const ajuste = async () => { for (let i = 0; i < 1200 && !X.ultimo() && !X.fallo(); i++) await e(50); await e(80); if (!X.ultimo()) throw new Error('el ajuste no terminó: ' + X.fallo()); };
    const abre = async (k) => { await clic('#v-inicio'); await clic('[data-ficha=' + k + ']'); };
    for (const k of Fichas.lista) { await abre(k); espero(document.documentElement.scrollWidth <= innerWidth + 1, 'la ficha vacía ' + k + ' se sale'); espero(!/NaN|undefined|null|Infinity/.test(v.innerHTML), 'ficha vacía ' + k + ' con valores rotos'); }
    Informe.abrir(); await e(60); espero(/Todavía no hay datos/.test(hoja()) && id('n-pdf').disabled, 'informe sin datos');
    // Dos medidas: salto y pendiente. Sin clima no hay años.
    await abre('pendiente'); await pon('#c-salto', '3'); espero(/Falta la pendiente/.test(res()), 'con solo el salto: ' + res());
    await pon('#c-pendiente', '16,8'); espero(/κt/.test(res()) && id('s-texto').value.trim() === '3, 16.8, 0', 'la medida pasa a la sección completa: ' + id('s-texto').value);
    await pon('#c-terreno', '2,75'); const ktp = X.mediciones().mediana; espero(ktp > 9.5 && ktp < 10.5, 'κt de la medida: ' + ktp);
    await abre('edad'); espero(/Falta el clima/.test(res()), 'sin clima: ' + res());
    Informe.abrir(); await e(60); espero(/Elegir el clima/.test(hoja()) && !/años.*de probabilidad/.test(hoja()) && !id('n-pdf').disabled, 'informe con una sola medida');
    await abre('clima'); await clic('[data-clima=ninguno]', v); await abre('edad'); espero(/Sin edad en años/.test(res()), 'clima húmedo sin κ: ' + res());
    await abre('clima'); await clic('[data-clima=avouac93]', v); espero(/1.00 a 6.00/.test(res()), 'κ elegido: ' + res()); await clic('.f-mas [data-paso=edad]', v);
    const E1 = X.resultado().E; espero(/años/.test(res()) && Math.abs(E1.mediana - ktp / Math.sqrt(6)) < 0.15, 'edad con la pendiente: ' + E1.mediana + ' ' + res());
    // Otra medida y quitarla.
    await abre('pendiente'); await clic('[data-otra]', v); await pon('#c-salto', '6'); await pon('#c-pendiente', '25,1'); espero(X.mediciones().filas.length === 2, 'segunda medida'); await clic('[data-quita]', v); espero(X.mediciones().filas.length === 1, 'quitar una medida: ' + id('s-texto').value);
    // El deslizador escribe el mismo dato.
    const r = v.querySelector('[data-control=salto] input[type=range]'); r.value = 500; r.dispatchEvent(new Event('input', { bubbles: true })); await e(40); espero(+v.querySelector('#c-salto').value === X.mediciones().filas[0].d.dosA, 'el deslizador y el número no coinciden');
    r.value = 541; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); await pon('#c-salto', '3');
    // Perfil pegado.
    await abre('perfil'); await pon('.f-pega', Ejemplos.generar('uno').texto.replace('0,96.066', '0,96.07')); X.alDia(); await ajuste();
    espero(/2.99/.test(res()) && /12/.test(res()), 'perfil: ' + res()); espero(!v.querySelector('.f-ej'), 'un perfil propio marcado como ejemplo');
    await abre('edad'); espero(v.querySelectorAll('[data-fuente]').length === 2 && X.fuente() === 'perfil', 'dos orígenes de κt');
    await clic('.f-mas [data-detalle]', v); espero(vista() === 'detalle' && location.hash === '#edad' && /ka/.test(id('t-cifras').textContent), 'más detalle de la edad');
    const lleva = [...document.querySelectorAll('#t-llevar a')], dato = lleva.length && JSON.parse(atob(lleva[0].href.split('#d=')[1].replace(/-/g, '+').replace(/_/g, '/')));
    espero(lleva.length === 1 && Math.abs(dato.d['k-d'] - 3) < 0.05 && dato.p === 'campo', 'enlace a la calculadora: ' + JSON.stringify(dato));
    await clic('#edad [data-menos]'); espero(location.hash === '#ficha-edad', 'menos detalle vuelve a su ficha');
    history.back(); await e(250); espero(location.hash === '#edad' && vista() === 'detalle', 'atrás vuelve al detalle: ' + location.hash); history.back(); await e(250); espero(location.hash === '#ficha-edad' && vista() === 'ficha', 'atrás vuelve a la ficha: ' + location.hash);
    // El tiempo no entra al informe y comparte los datos con su sección.
    await abre('tiempo'); await pon('#c-edad', '12000'); espero(+id('f-edad').value === 12, 'la edad del modelo pasa a su sección: ' + id('f-edad').value);
    // Informe completo con texto hostil.
    id('e-nombre').value = '<b id=malo>X'; id('e-notas').value = '<img src=x>'; id('p-texto').value = 'perfil,distancia,elevacion\\n' + id('p-texto').value.split('\\n').slice(1).map((l) => '<i id=malo2>,' + l).join('\\n'); X.alDia(); await ajuste();
    Informe.abrir(); await e(120); const t = Informe.texto();
    espero(!id('malo') && !id('malo2') && !id('hoja').querySelector('img') && /<b id=malo>X/.test(hoja()) && /<i id=malo2>/.test(hoja()), 'el informe no escapa el texto');
    for (const x of ['Cuándo se formó', 'La pendiente', '¿Cuadran los datos?', 'Qué se supuso', 'Qué falta', 'Avouac, J.-P. (1993)']) espero(hoja().includes(x), 'el informe no dice «' + x + '»');
    espero(!/Hotan|Wallace, R. E. \\(1977\\)/.test(hoja()), 'el informe cita lo que no usó'); espero(!/undefined|NaN|null|\\[object/.test(t + hoja()), 'valores rotos en el informe');
    espero(document.documentElement.scrollWidth <= innerWidth + 1, 'el informe se sale de la pantalla');
    dispatchEvent(new Event('beforeprint')); espero(document.body.classList.contains('imprime') && /^Informe/.test(document.title), 'impresión del informe'); dispatchEvent(new Event('afterprint')); espero(document.title === 'Edad de escarpes por difusión', 'título tras imprimir: ' + document.title);
    await clic('#v-inicio'); espero(document.querySelectorAll('.ficha.lista').length === 4 && !id('malo') && !id('malo2'), 'marcas del inicio');
    // Si cambian los datos, el resultado anterior no se usa.
    id('p-texto').value = id('p-texto').value + '\\n'; X.guardar(); espero(!X.ultimo(), 'resultado viejo tomado por vigente'); X.alDia(); await ajuste();
    return malas;
  })()`);
  mal.forEach((x) => fallos.push(nombre + ": " + x)); fichas += 5;
  // Segunda visita con datos guardados: el inicio, una ficha y el informe salen con lo suyo.
  for (const [h, que] of [["", ".ficha.lista"], ["#ficha-edad", "#vista-ficha .f-caja"], ["#informe", "#hoja h3"], ["#clima", "#clima.activo"]]) {
    await pedir("Page.navigate", { url: "about:blank" }, s); await pausa(150);
    await pedir("Page.navigate", { url: base + h }, s);
    if (!await esperar(`document.readyState === "complete" && !!document.querySelector('${que}')`)) fallos.push(`${nombre}: al volver, «${h || "inicio"}» sale vacío`);
  }
  // Un enlace de la versión anterior abre su perfil ajustado sin sobrescribir los datos locales.
  const guardado = await evaluar("localStorage.getItem('escarpes-difusion-v1')");
  await pedir("Page.navigate", { url: "about:blank" }, s); await pausa(150);
  await pedir("Page.navigate", { url: base + "?enlace#d=" + encodeURIComponent(JSON.stringify({ "p-texto": "0 0\n1 0\n2 0\n3 0\n4 0.02\n5 0.1\n6 0.4\n7 0.9\n8 1.4\n9 1.8\n10 1.95\n11 2\n12 2\n13 2\n14 2", "k-preset": "avouac93", "k-modo": "rango", "k-1": "1", "k-2": "6" })) }, s); await pausa(4000);
  await esperar("!!window.Escarpes && (Escarpes.ultimo() !== null || !!Escarpes.fallo())");
  const enl = await evaluar("document.body.dataset.vista + location.hash + !!Escarpes.ultimo()");
  if (enl !== "detalle#ajustetrue") fallos.push(nombre + ": un enlace anterior no abre su perfil: " + enl);
  if (!guardado || guardado !== await evaluar("localStorage.getItem('escarpes-difusion-v1')")) fallos.push(nombre + ": el enlace sustituyó los datos locales");
  const sinKappa = await evaluar("(() => { Escarpes.ponerPreset('propio'); return !Escarpes.kappa() && !Escarpes.resultado()?.E; })()");
  if (!sinKappa) fallos.push(nombre + ": se usó un κ propio sin introducirlo");
  await evaluar("localStorage.clear()");
  oyentes.splice(oyentes.indexOf(oir), 1);
  await pedir("Target.closeTarget", { targetId });
}
try {
  await revisar("escritorio", 1366, 850, false);
  await revisar("celular", 360, 740, true);
} catch (e) { fallos.push(e.message); }
ws.close(); proceso.kill(); servidor.close(); servidor.closeAllConnections();
await new Promise((ok) => { if (proceso.exitCode !== null) ok(); else { proceso.on("exit", ok); setTimeout(ok, 3000).unref(); } });
await rm(perfil, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
[...new Set(fallos)].forEach((f) => console.log("FALLA " + f));
console.log(fallos.length ? fallos.length + " fallos" : `Página OK: ${pestanas} secciones y ${fichas} fichas revisadas en escritorio y celular`);
process.exit(fallos.length ? 1 : 0);
