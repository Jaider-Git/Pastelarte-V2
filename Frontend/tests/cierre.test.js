import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

class MemoriaLocalStorage {
  constructor() { this.datos = new Map(); }
  getItem(clave) { return this.datos.has(clave) ? this.datos.get(clave) : null; }
  setItem(clave, valor) { this.datos.set(clave, String(valor)); }
  removeItem(clave) { this.datos.delete(clave); }
}

test("imagen de producto almacenada se resuelve por el endpoint público validado", () => {
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" } };
  vm.runInContext(readFileSync(new URL("../js/utilidades.js", import.meta.url), "utf8"), vm.createContext({ window, Intl, Number, String, Set, Error }));
  assert.equal(
    window.PastelarteUtils.resolverImagen("productos/123e4567-e89b-12d3-a456-426614174000.png"),
    "http://localhost:8080/api/productos/imagenes/123e4567-e89b-12d3-a456-426614174000.png"
  );
  assert.equal(window.PastelarteUtils.resolverImagen("personalizaciones/privada.png"), "imagen/LOGO1.png");
});

test("contacto usa la capa API V2 central y JSON", async () => {
  const storage = new MemoriaLocalStorage();
  const solicitudes = [];
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData, CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitudes.push({ url, opciones });
      return new Response(JSON.stringify({ idMensajeContacto: 1 }), { status: 201, headers: { "content-type": "application/json" } });
    }
  }));
  await window.PastelarteApi.mensajesContacto.crear({ nombre: "Ana", correo: "ana@example.com", telefono: "300", mensaje: "Hola" });
  assert.equal(solicitudes[0].url, "http://localhost:8080/api/mensajes-contacto");
  assert.equal(solicitudes[0].opciones.method, "POST");
  assert.equal(solicitudes[0].opciones.headers.get("Content-Type"), "application/json");
});

test("todas las referencias locales de scripts HTML existen y respetan el orden compartido", () => {
  const raiz = new URL("../", import.meta.url);
  for (const nombre of readdirSync(raiz).filter(archivo => archivo.endsWith(".html"))) {
    const html = readFileSync(new URL(nombre, raiz), "utf8");
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(coincidencia => coincidencia[1]);
    scripts.forEach(ruta => assert.equal(existsSync(new URL(ruta, raiz)), true, `${nombre}: falta ${ruta}`));
    if (scripts.includes("js/api.js")) {
      assert.ok(scripts.indexOf("js/config.js") < scripts.indexOf("js/api.js"), `${nombre}: config debe preceder api`);
      assert.ok(scripts.indexOf("js/utilidades.js") < scripts.indexOf("js/api.js"), `${nombre}: utilidades debe preceder api`);
    }
  }
});

test("los enlaces internos entre páginas apuntan a HTML existentes", () => {
  const raiz = new URL("../", import.meta.url);
  for (const nombre of readdirSync(raiz).filter(archivo => archivo.endsWith(".html"))) {
    const html = readFileSync(new URL(nombre, raiz), "utf8");
    const enlaces = [...html.matchAll(/href="([^"#?]+\.html)(?:[?#][^"]*)?"/g)].map(coincidencia => coincidencia[1]);
    enlaces.forEach(ruta => assert.equal(existsSync(new URL(ruta, raiz)), true, `${nombre}: enlace roto a ${ruta}`));
  }
});

test("las 20 páginas usan rutas CSS válidas y no conservan ccs", () => {
  const raiz = new URL("../", import.meta.url);
  const paginas = readdirSync(raiz).filter(archivo => archivo.endsWith(".html"));
  assert.equal(paginas.length, 20);
  for (const nombre of paginas) {
    const html = readFileSync(new URL(nombre, raiz), "utf8");
    assert.equal(html.includes("ccs/"), false, `${nombre}: conserva la ruta ccs/`);
    const estilos = [...html.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map(coincidencia => coincidencia[1]);
    estilos.forEach(ruta => assert.equal(existsSync(new URL(ruta, raiz)), true, `${nombre}: falta ${ruta}`));
  }
});

test("la navegación visual compartida está instalada en todas las páginas públicas", () => {
  const raiz = new URL("../", import.meta.url);
  const paginasPublicas = readdirSync(raiz).filter(archivo => archivo.endsWith(".html") && archivo !== "admin.html");
  assert.equal(paginasPublicas.length, 19);
  paginasPublicas.forEach(nombre => {
    const html = readFileSync(new URL(nombre, raiz), "utf8");
    assert.match(html, /js\/navegacion\.js/, `${nombre}: falta navegación compartida`);
  });
});

test("el footer global está aislado de componentes internos", () => {
  const raiz = new URL("../", import.meta.url);
  const paginasPublicas = readdirSync(raiz).filter(archivo => archivo.endsWith(".html") && archivo !== "admin.html");
  paginasPublicas.forEach(nombre => {
    const html = readFileSync(new URL(nombre, raiz), "utf8");
    assert.equal((html.match(/<footer(?:\s|>)/g) || []).length, 1, `${nombre}: debe tener un único footer semántico`);
    assert.match(html, /<footer class="site-footer">/, `${nombre}: el footer principal debe estar identificado`);
  });
  const creaciones = readFileSync(new URL("creaciones.html", raiz), "utf8");
  assert.equal((creaciones.match(/class="testimonio-autor"/g) || []).length, 5);
  assert.doesNotMatch(creaciones, /<blockquote[^>]*>[\s\S]*?<footer>/);
  const navegacion = readFileSync(new URL("../js/navegacion.js", import.meta.url), "utf8");
  assert.match(navegacion, /querySelector\("\.site-footer"\)/);
  assert.doesNotMatch(navegacion, /querySelector\("footer"\)/);
  const css = readdirSync(new URL("../css/", import.meta.url))
    .filter(nombre => nombre.endsWith(".css"))
    .map(nombre => readFileSync(new URL(`../css/${nombre}`, import.meta.url), "utf8"))
    .join("\n");
  assert.doesNotMatch(css, /(^|})\s*footer(?=[\s,{>.:#\[])/m);
});

test("creaciones es una galería editorial sin lógica comercial ni llamadas propias", () => {
  const raiz = new URL("../", import.meta.url);
  const html = readFileSync(new URL("creaciones.html", raiz), "utf8");
  const imagenes = [...html.matchAll(/src="(imagen\/personalizados\/[^"]+)"/g)].map(coincidencia => coincidencia[1]);
  assert.equal(new Set(imagenes).size, imagenes.length, "No debe duplicar una imagen dentro de la página");
  imagenes.forEach(ruta => assert.equal(existsSync(new URL(ruta, raiz)), true, `Falta ${ruta}`));
  assert.match(html, /href="personalizar\.html"/);
  assert.doesNotMatch(html, /Agregar al carrito|precio|stock|catalogo-dinamico\.js|fetch\(/i);
  assert.equal((html.match(/data-testimonio-estatico/g) || []).length, 5);
  assert.match(html, /data-contenido-estatico="demostracion"/);
  assert.match(readFileSync(new URL("../js/navegacion.js", import.meta.url), "utf8"), /href = "creaciones\.html"/);
});

test("los visores privados y de pedido comparten un modal accesible", () => {
  const raiz = new URL("../", import.meta.url);
  const admin = readFileSync(new URL("admin.html", raiz), "utf8");
  const perfil = readFileSync(new URL("perfil.html", raiz), "utf8");
  const modal = readFileSync(new URL("../js/modal.js", import.meta.url), "utf8");
  const estilos = readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  const adminJs = readFileSync(new URL("../js/admin.js", import.meta.url), "utf8");
  const perfilJs = readFileSync(new URL("../js/perfil.js", import.meta.url), "utf8");

  for (const html of [admin, perfil]) {
    assert.match(html, /class="[^"]*modal-pastelarte/);
    assert.match(html, /role="dialog"/);
    assert.match(html, /aria-modal="true"/);
    assert.match(html, /js\/modal\.js/);
  }
  assert.match(modal, /evento\.target === dialogo/);
  assert.match(modal, /modal-abierto/);
  assert.match(modal, /focoAnterior.*focus/s);
  assert.match(estilos, /\.modal-pastelarte \{ position:fixed; inset:0;/);
  assert.match(adminJs, /URL\.createObjectURL\(archivo\)/);
  assert.match(adminJs, /PastelarteModal\.abrir/);
  assert.doesNotMatch(perfilJs, /scrollIntoView/);
  assert.match(perfilJs, /const detallesPedidos = new Map\(\)/);
});

test("fuentes activas no conservan APIs, IDs o flujos heredados", () => {
  const raiz = new URL("../", import.meta.url);
  const fuentes = [
    ...readdirSync(raiz).filter(nombre => nombre.endsWith(".html")).map(nombre => new URL(nombre, raiz)),
    ...readdirSync(new URL("../js/", import.meta.url)).filter(nombre => nombre.endsWith(".js")).map(nombre => new URL(`../js/${nombre}`, import.meta.url))
  ];
  const contenido = fuentes.map(archivo => readFileSync(archivo, "utf8")).join("\n");
  for (const patron of ["/clientes/", "clienteId", "idRol", "pendiente_cotizacion", "cotizado", "EN_RUTA", "readAsDataURL", "data:image", "/pedidos/con-comprobante"]) {
    assert.equal(contenido.includes(patron), false, `No debe permanecer ${patron}`);
  }
  assert.equal((contenido.match(/fetch\(/g) || []).length, 1, "fetch debe existir únicamente dentro de api.js");
});
