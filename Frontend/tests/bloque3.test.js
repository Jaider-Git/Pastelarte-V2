import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

class MemoriaLocalStorage {
  constructor() { this.datos = new Map(); }
  getItem(clave) { return this.datos.has(clave) ? this.datos.get(clave) : null; }
  setItem(clave, valor) { this.datos.set(clave, String(valor)); }
  removeItem(clave) { this.datos.delete(clave); }
}

function cargarCarrito(storage = new MemoriaLocalStorage()) {
  const eventos = new Map();
  const window = {
    PastelarteUtils: {
      crearElementoSeguro: () => ({}),
      resolverImagen: ruta => ruta,
      formatearMoneda: valor => String(valor)
    },
    addEventListener: (tipo, listener) => eventos.set(tipo, listener),
    dispatchEvent: evento => eventos.get(evento.type)?.(evento)
  };
  const contexto = vm.createContext({
    window,
    globalThis: { crypto: webcrypto },
    crypto: webcrypto,
    localStorage: storage,
    document: { addEventListener() {}, querySelectorAll: () => [], getElementById: () => null },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    console, Math, Date, JSON, Number, String, Array, Object
  });
  vm.runInContext(readFileSync(new URL("../js/carrito.js", import.meta.url), "utf8"), contexto);
  return { carrito: window.PastelarteCarrito, storage };
}

function linea(cambios = {}) {
  return {
    idProducto: 7,
    idProductoPorcion: 21,
    cantidad: 1,
    nombre: "Pastel de prueba",
    imagen: "imagen/pastel.jpg",
    precioBaseEstimado: 30000,
    porcion: { porciones: 10, precioAdicional: 5000 },
    ...cambios
  };
}

test("combina la misma configuración y conserva porciones distintas", () => {
  const { carrito } = cargarCarrito();
  carrito.agregar(linea());
  carrito.agregar(linea({ cantidad: 2 }));
  carrito.agregar(linea({ idProductoPorcion: 22, porcion: { porciones: 20, precioAdicional: 12000 } }));
  const guardado = carrito.obtener();
  assert.equal(guardado.length, 2);
  assert.equal(guardado[0].cantidad, 3);
  assert.equal(guardado[1].idProductoPorcion, 22);
});

test("mantiene personalizaciones distintas como líneas separadas", () => {
  const { carrito } = cargarCarrito();
  const base = { tamano: "10 porciones", sabor: "Vainilla", tipoDecoracion: "BASICA", costoExtraEstimado: 5000 };
  carrito.agregar(linea({ personalizacion: { ...base, mensaje: "Ana" } }));
  carrito.agregar(linea({ personalizacion: { ...base, mensaje: "Luis" } }));
  carrito.agregar(linea({ personalizacion: { ...base, mensaje: "Ana" } }));
  const guardado = carrito.obtener();
  assert.equal(guardado.length, 2);
  assert.equal(guardado[0].cantidad, 2);
  assert.equal(guardado[1].cantidad, 1);
});

test("una recompra idéntica se integra al carrito existente sin reemplazarlo", () => {
  const { carrito } = cargarCarrito();
  const configuracion = linea({
    cantidad: 1,
    personalizacion: { tamano: "10 porciones", sabor: "Vainilla", tipoDecoracion: "BASICA", mensaje: "Ana", descripcion: "Flores", imagen: null, costoExtraEstimado: 5000 }
  });
  carrito.agregar(configuracion);
  carrito.agregar({ ...configuracion, cantidad: 2 });
  carrito.agregar(linea({ idProducto: 8, idProductoPorcion: 30, nombre: "Producto que ya estaba" }));
  const guardado = carrito.obtener();
  assert.equal(guardado.length, 2);
  assert.equal(guardado.find(item => item.idProducto === 7).cantidad, 3);
  assert.ok(guardado.some(item => item.idProducto === 8));
});

test("calcula estimaciones, modifica cantidad, elimina y persiste", () => {
  const primera = cargarCarrito();
  const agregada = primera.carrito.agregar(linea({
    cantidad: 2,
    personalizacion: { tipoDecoracion: "ESPECIAL", costoExtraEstimado: 10000 }
  }));
  assert.equal(primera.carrito.totalEstimado(), 90000);
  primera.carrito.cambiarCantidad(agregada.lineaId, 3);
  assert.equal(primera.carrito.totalEstimado(), 135000);

  const recarga = cargarCarrito(primera.storage);
  assert.equal(recarga.carrito.obtener()[0].cantidad, 3);
  recarga.carrito.eliminar(agregada.lineaId);
  assert.deepEqual(recarga.carrito.obtener(), []);
  recarga.carrito.agregar(linea());
  recarga.carrito.vaciar();
  assert.equal(recarga.storage.getItem(recarga.carrito.clave), null);
});

test("la carga de referencia usa multipart, ruta V2 y JWT", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-prueba");
  let solicitud;
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  const contexto = vm.createContext({
    window, localStorage: storage, Headers, FormData, Blob,
    CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitud = { url, opciones };
      return new Response(JSON.stringify({ ruta: "personalizaciones/uuid.png" }), {
        status: 200,
        headers: { "content-type": "application/json" }
      });
    }
  });
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), contexto);
  const archivo = new Blob(["png"], { type: "image/png" });
  const respuesta = await window.PastelarteApi.personalizaciones.subirImagenReferencia(archivo);
  assert.equal(solicitud.url, "http://localhost:8080/api/personalizaciones/imagen-referencia");
  assert.equal(solicitud.opciones.headers.get("Authorization"), "Bearer jwt-prueba");
  assert.ok(solicitud.opciones.body instanceof FormData);
  assert.equal(solicitud.opciones.headers.has("Content-Type"), false);
  assert.equal(respuesta.ruta, "personalizaciones/uuid.png");
});

test("valida tipo, extensión y tamaño de la imagen antes de subir", () => {
  const window = { PastelarteConfig: { maxImagenReferenciaBytes: 5 * 1024 * 1024 } };
  const contexto = vm.createContext({
    window, Intl,
    document: { createElement: () => ({}) },
    Number, String, Set, Error
  });
  vm.runInContext(readFileSync(new URL("../js/utilidades.js", import.meta.url), "utf8"), contexto);
  const validar = window.PastelarteUtils.validarImagenReferencia;
  assert.equal(validar({ name: "referencia.webp", type: "image/webp", size: 2048 }), true);
  assert.throws(() => validar({ name: "referencia.svg", type: "image/svg+xml", size: 2048 }), /JPEG, PNG o WebP/);
  assert.throws(() => validar({ name: "referencia.png", type: "image/png", size: 6 * 1024 * 1024 }), /5 MB/);
  assert.throws(() => validar({ name: "referencia.exe", type: "image/png", size: 2048 }), /JPEG, PNG o WebP/);
});
