import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

class MemoriaLocalStorage {
  constructor() { this.datos = new Map(); }
  getItem(clave) { return this.datos.has(clave) ? this.datos.get(clave) : null; }
  setItem(clave, valor) { this.datos.set(clave, String(valor)); }
  removeItem(clave) { this.datos.delete(clave); }
}

function cargarPerfil() {
  const window = {};
  vm.runInContext(
    readFileSync(new URL("../js/perfil.js", import.meta.url), "utf8"),
    vm.createContext({ window, document: { addEventListener() {} }, localStorage: new MemoriaLocalStorage(), Intl, Date, Number, String, Boolean, Object, Error })
  );
  return window.PastelartePerfil;
}

test("los estados de pedido y pago son exclusivamente los V2", () => {
  const perfil = cargarPerfil();
  assert.deepEqual(Object.keys(perfil.estadosPedido).sort(), ["CANCELADO", "CONFIRMADO", "ENTREGADO", "EN_PREPARACION", "LISTO", "PENDIENTE"].sort());
  assert.deepEqual(Object.keys(perfil.estadosPago).sort(), ["PAGADO", "PENDIENTE", "RECHAZADO"].sort());
  assert.equal(perfil.etiquetaEstado("pedido", "EN_PREPARACION"), "En preparación");
  assert.equal(perfil.etiquetaEstado("pago", "RECHAZADO"), "Rechazado");
});

test("actualización de perfil incluye únicamente nombre, dirección y teléfono", () => {
  const perfil = cargarPerfil();
  const datos = perfil.datosActualizacion({
    idUsuario: 77,
    nombre: "  Ana Mora  ",
    correo: "otro@example.com",
    direccion: "  Calle 10  ",
    telefono: " 3001234567 ",
    rol: "ADMIN",
    contrasena: "secreto"
  });
  assert.deepEqual(JSON.parse(JSON.stringify(datos)), {
    nombre: "Ana Mora", direccion: "Calle 10", telefono: "3001234567"
  });
});

test("detecta personalización completa en el detalle", () => {
  const perfil = cargarPerfil();
  assert.equal(perfil.tienePersonalizacion({ tipoDecoracion: "PREMIUM", costoExtra: 15000, imagen: "personalizaciones/privada.png" }), true);
  assert.equal(perfil.tienePersonalizacion({ tamano: null, sabor: null, tipoDecoracion: null, mensaje: null, descripcion: null, imagen: null, costoExtra: null }), false);
});

test("solo ofrece comprobante para NEQUI rechazado o pendiente sin archivo", () => {
  const perfil = cargarPerfil();
  const pedido = estado => ({ pago: { idPago: 9, metodoPagoCodigo: "NEQUI", estado, comprobante: null } });
  assert.equal(perfil.necesitaComprobante(pedido("RECHAZADO")), true);
  assert.equal(perfil.necesitaComprobante(pedido("PENDIENTE")), true);
  assert.equal(perfil.necesitaComprobante({ pago: { ...pedido("PENDIENTE").pago, comprobante: "comprobantes/x.png" } }), false);
  assert.equal(perfil.necesitaComprobante({ pago: { ...pedido("RECHAZADO").pago, metodoPagoCodigo: "EFECTIVO" } }), false);
  assert.equal(perfil.necesitaComprobante({ pago: { ...pedido("PAGADO").pago } }), false);
});

test("reenvío llama solo pagos y nunca crea otro pedido", async () => {
  const perfil = cargarPerfil();
  let pagos = 0;
  let checkout = 0;
  const archivo = { name: "nuevo.webp" };
  const api = {
    pagos: { subirComprobante: async (idPago, recibido) => { pagos += 1; assert.equal(idPago, 44); assert.equal(recibido, archivo); return { idPago, estado: "PENDIENTE" }; } },
    pedidos: { checkout: async () => { checkout += 1; } }
  };
  const respuesta = await perfil.reenviarComprobante(api, 44, archivo);
  assert.equal(respuesta.estado, "PENDIENTE");
  assert.equal(pagos, 1);
  assert.equal(checkout, 0);
});

test("capa API usa me, actualización limitada, pedidos propios y detalle", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-perfil");
  const solicitudes = [];
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData,
    CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitudes.push({ url, opciones });
      return new Response(JSON.stringify(url.includes("mis-pedidos") ? [] : { idPedido: 31, nombre: "Ana" }), { status: 200, headers: { "content-type": "application/json" } });
    }
  }));
  await window.PastelarteApi.usuarios.actual();
  await window.PastelarteApi.usuarios.actualizarActual({ nombre: "Ana", direccion: "Calle", telefono: "300" });
  await window.PastelarteApi.pedidos.listarMios();
  await window.PastelarteApi.pedidos.obtener(31);

  assert.deepEqual(solicitudes.map(item => [item.url, item.opciones.method || "GET"]), [
    ["http://localhost:8080/api/usuarios/me", "GET"],
    ["http://localhost:8080/api/usuarios/me", "PUT"],
    ["http://localhost:8080/api/pedidos/mis-pedidos", "GET"],
    ["http://localhost:8080/api/pedidos/31", "GET"]
  ]);
  assert.deepEqual(JSON.parse(solicitudes[1].opciones.body), { nombre: "Ana", direccion: "Calle", telefono: "300" });
  solicitudes.forEach(item => assert.equal(item.opciones.headers.get("Authorization"), "Bearer jwt-perfil"));
});

test("reenvío API usa multipart sin Content-Type manual", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-reenvio");
  let solicitud;
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData, Blob,
    CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitud = { url, opciones };
      return new Response(JSON.stringify({ idPago: 52, estado: "PENDIENTE", comprobante: "comprobantes/nuevo.webp" }), { status: 200, headers: { "content-type": "application/json" } });
    }
  }));
  await window.PastelarteApi.pagos.subirComprobante(52, new Blob(["webp"], { type: "image/webp" }));
  assert.equal(solicitud.url, "http://localhost:8080/api/pagos/52/comprobante");
  assert.ok(solicitud.opciones.body instanceof FormData);
  assert.equal(solicitud.opciones.headers.has("Content-Type"), false);
});
