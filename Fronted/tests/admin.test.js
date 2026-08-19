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

function cargarAdmin() {
  const window = {};
  vm.runInContext(readFileSync(new URL("../js/admin.js", import.meta.url), "utf8"), vm.createContext({
    window, document: { addEventListener() {} }, Number, String, Object, Math
  }));
  return window.PastelarteAdmin;
}

test("acceso visual ADMIN acepta ADMIN y rechaza CLIENTE", () => {
  const admin = cargarAdmin();
  assert.equal(admin.puedeAcceder({ rol: "ADMIN" }), true);
  assert.equal(admin.puedeAcceder({ rol: "CLIENTE" }), false);
  assert.equal(admin.puedeAcceder(null), false);
});

test("productos y porciones usan exclusivamente el modelo V2", () => {
  const admin = cargarAdmin();
  const producto = admin.datosProducto({
    nombre: " Torta floral ", descripcion: " Rosas ", categoria: "pastel",
    precioBase: "80000", imagen: " imagen/Pasteles/floral.jpg ", stock: 99,
    porciones: "8-10", estado: "INACTIVO"
  });
  assert.deepEqual(JSON.parse(JSON.stringify(producto)), {
    nombre: "Torta floral", descripcion: "Rosas", categoria: "pastel",
    precioBase: 80000, imagen: "imagen/Pasteles/floral.jpg"
  });
  const porcion = admin.datosPorcion({ porciones: "12", precioAdicional: "15000", estado: "INACTIVO", producto: 4 });
  assert.deepEqual(JSON.parse(JSON.stringify(porcion)), { porciones: 12, precioAdicional: 15000, estado: "INACTIVO" });
});

test("filtro de productos usa los códigos reales de categoría sin alterar el listado", () => {
  const admin = cargarAdmin();
  const productos = [
    { idProducto: 1, categoria: "pastel" },
    { idProducto: 2, categoria: "postres" },
    { idProducto: 3, categoria: "ceroazucar" },
    { idProducto: 4, categoria: "adicionales" }
  ];
  assert.deepEqual(admin.filtrarProductosPorCategoria(productos, "pastel").map(item => item.idProducto), [1]);
  assert.deepEqual(admin.filtrarProductosPorCategoria(productos, "postres").map(item => item.idProducto), [2]);
  assert.deepEqual(admin.filtrarProductosPorCategoria(productos, "ceroazucar").map(item => item.idProducto), [3]);
  assert.deepEqual(admin.filtrarProductosPorCategoria(productos, "adicionales").map(item => item.idProducto), [4]);
  assert.deepEqual(JSON.parse(JSON.stringify(admin.filtrarProductosPorCategoria(productos, "").map(item => item.idProducto))), [1, 2, 3, 4]);
  assert.equal(productos.length, 4);
});

test("buscador de clientes filtra por nombre o correo sin distinguir mayúsculas ni tildes", () => {
  const admin = cargarAdmin();
  const clientes = [
    { idUsuario: 1, nombre: "María Gómez", correo: "maria@example.com" },
    { idUsuario: 2, nombre: "Luis Pérez", correo: "ventas.luis@example.com" }
  ];
  assert.deepEqual(admin.filtrarClientes(clientes, "maria").map(item => item.idUsuario), [1]);
  assert.deepEqual(admin.filtrarClientes(clientes, "GÓMEZ").map(item => item.idUsuario), [1]);
  assert.deepEqual(admin.filtrarClientes(clientes, "ventas.luis").map(item => item.idUsuario), [2]);
  assert.deepEqual(JSON.parse(JSON.stringify(admin.filtrarClientes(clientes, "").map(item => item.idUsuario))), [1, 2]);
});

test("pedidos se filtran por búsqueda, fecha y estados de forma combinable", () => {
  const admin = cargarAdmin();
  const pedidos = [
    { idPedido: 101, nombreUsuario: "María Gómez", correoUsuario: "maria@example.com", fecha: "2026-08-01T10:00:00", estado: "PENDIENTE", pago: { estado: "PENDIENTE" } },
    { idPedido: 102, nombreUsuario: "Luis Pérez", correoUsuario: "luis@example.com", fecha: "2026-08-10T12:00:00", estado: "CONFIRMADO", pago: { estado: "PAGADO" } },
    { idPedido: 103, nombreUsuario: "Ana Ruiz", correoUsuario: "ana@pastel.co", fecha: "2026-08-20T08:00:00", estado: "CANCELADO", pago: { estado: "RECHAZADO" } }
  ];
  assert.deepEqual(admin.filtrarPedidos(pedidos, { busqueda: "102" }).map(p => p.idPedido), [102]);
  assert.deepEqual(admin.filtrarPedidos(pedidos, { busqueda: "maria" }).map(p => p.idPedido), [101]);
  assert.deepEqual(admin.filtrarPedidos(pedidos, { busqueda: "ana@pastel" }).map(p => p.idPedido), [103]);
  assert.deepEqual(admin.filtrarPedidos(pedidos, { desde: "2026-08-05", hasta: "2026-08-20" }).map(p => p.idPedido), [102, 103]);
  assert.deepEqual(admin.filtrarPedidos(pedidos, { estadoPedido: "CONFIRMADO" }).map(p => p.idPedido), [102]);
  assert.deepEqual(admin.filtrarPedidos(pedidos, { estadoPago: "RECHAZADO" }).map(p => p.idPedido), [103]);
  assert.deepEqual(admin.filtrarPedidos(pedidos, { busqueda: "luis", desde: "2026-08-10", hasta: "2026-08-10", estadoPedido: "CONFIRMADO", estadoPago: "PAGADO" }).map(p => p.idPedido), [102]);
});

test("mensajes se filtran por texto y rango inclusivo de fechas", () => {
  const admin = cargarAdmin();
  const mensajes = [
    { idMensaje: 1, nombre: "Camila", correo: "camila@example.com", mensaje: "Consulta sobre boda", fecha: "2026-07-31T23:00:00" },
    { idMensaje: 2, nombre: "José", correo: "jose@example.com", mensaje: "Necesito una torta", fecha: "2026-08-05T09:00:00" },
    { idMensaje: 3, nombre: "Laura", correo: "laura@example.com", asunto: "Cumpleaños", mensaje: "Cotización", fecha: "2026-08-12T14:00:00" }
  ];
  assert.deepEqual(admin.filtrarMensajes(mensajes, { busqueda: "torta" }).map(m => m.idMensaje), [2]);
  assert.deepEqual(admin.filtrarMensajes(mensajes, { busqueda: "cumpleanos" }).map(m => m.idMensaje), [3]);
  assert.deepEqual(admin.filtrarMensajes(mensajes, { desde: "2026-08-05", hasta: "2026-08-12" }).map(m => m.idMensaje), [2, 3]);
});

test("panel ofrece limpieza de filtros y no inventa fecha de registro para clientes", () => {
  const html = readFileSync(new URL("../admin.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../js/admin.js", import.meta.url), "utf8");
  const usuario = readFileSync(new URL("../../Backend/src/main/java/com/pastelarte/pastelarte_api/entities/Usuario.java", import.meta.url), "utf8");
  for (const id of ["limpiarFiltrosPedidos", "limpiarFiltrosMensajes", "limpiarBusquedaClientes", "resumenPedidos", "resumenMensajes"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
    assert.match(js, new RegExp(id));
  }
  assert.doesNotMatch(usuario, /fechaRegistro|fecha_registro|createdAt/i);
  assert.doesNotMatch(html, /id=["'][^"']*(fecha|desde|hasta)[^"']*Clientes/i);
});

test("transiciones de pedido coinciden con las admitidas por backend", () => {
  const admin = cargarAdmin();
  assert.deepEqual([...admin.transicionesDesde("PENDIENTE")], ["CONFIRMADO", "CANCELADO"]);
  assert.deepEqual([...admin.transicionesDesde("CONFIRMADO")], ["EN_PREPARACION", "CANCELADO"]);
  assert.deepEqual([...admin.transicionesDesde("EN_PREPARACION")], ["LISTO", "CANCELADO"]);
  assert.deepEqual([...admin.transicionesDesde("LISTO")], ["ENTREGADO"]);
  assert.deepEqual([...admin.transicionesDesde("ENTREGADO")], []);
  assert.deepEqual([...admin.transicionesDesde("CANCELADO")], []);
  assert.equal(JSON.stringify(admin.estados).includes("EN_RUTA"), false);
});

test("capa API administrativa usa todos los endpoints V2 reales", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-admin");
  const solicitudes = [];
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData, Blob,
    CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitudes.push({ url, opciones });
      if (url.endsWith("/comprobante") || url.endsWith("/imagen-referencia")) return new Response(new Blob(["png"], { type: "image/png" }), { status: 200, headers: { "content-type": "image/png" } });
      if (opciones.method === "DELETE") return new Response(null, { status: 204 });
      return new Response(JSON.stringify([]), { status: 200, headers: { "content-type": "application/json" } });
    }
  }));
  const a = window.PastelarteApi.admin;
  await a.analitica.obtener();
  await a.productos.listar();
  await a.productos.crear({ nombre: "A" });
  await a.productos.actualizar(4, { nombre: "B" });
  await a.productos.cambiarEstado(4, "INACTIVO");
  await a.productos.eliminar(4);
  await a.productos.crearPorcion(4, { porciones: 8, precioAdicional: 0, estado: "ACTIVO" });
  await a.productos.actualizarPorcion(4, 9, { porciones: 12, precioAdicional: 5000, estado: "ACTIVO" });
  await a.productos.cambiarEstadoPorcion(4, 9, "INACTIVO");
  await a.productos.eliminarPorcion(4, 9);
  await a.productos.subirImagen(new Blob(["png"], { type: "image/png" }));
  await a.pedidos.listar();
  await a.pedidos.cambiarEstado(20, "CONFIRMADO");
  const referencia = await a.pedidos.imagenPersonalizacion(20, 21);
  assert.ok(referencia instanceof Blob);
  await a.pagos.aprobar(30);
  await a.pagos.rechazar(30);
  const comprobante = await a.pagos.comprobante(30);
  assert.ok(comprobante instanceof Blob);
  await a.clientes.listar();
  await a.mensajes.listar();
  await a.mensajes.cambiarLeido(40, true);

  assert.deepEqual(solicitudes.map(item => [item.url.replace("http://localhost:8080/api", ""), item.opciones.method || "GET"]), [
    ["/admin/analitica", "GET"],
    ["/admin/productos", "GET"],
    ["/admin/productos", "POST"],
    ["/admin/productos/4", "PUT"],
    ["/admin/productos/4/estado", "PATCH"],
    ["/admin/productos/4", "DELETE"],
    ["/admin/productos/4/porciones", "POST"],
    ["/admin/productos/4/porciones/9", "PUT"],
    ["/admin/productos/4/porciones/9/estado", "PATCH"],
    ["/admin/productos/4/porciones/9", "DELETE"],
    ["/admin/productos/imagen", "POST"],
    ["/admin/pedidos", "GET"],
    ["/admin/pedidos/20/estado", "PATCH"],
    ["/admin/pedidos/20/detalles/21/imagen-referencia", "GET"],
    ["/admin/pagos/30/aprobar", "POST"],
    ["/admin/pagos/30/rechazar", "POST"],
    ["/admin/pagos/30/comprobante", "GET"],
    ["/admin/clientes", "GET"],
    ["/admin/mensajes", "GET"],
    ["/admin/mensajes/40/leido", "PATCH"]
  ]);
  solicitudes.forEach(item => assert.equal(item.opciones.headers.get("Authorization"), "Bearer jwt-admin"));
  assert.deepEqual(JSON.parse(solicitudes[4].opciones.body), { estado: "INACTIVO" });
  assert.deepEqual(JSON.parse(solicitudes[8].opciones.body), { estado: "INACTIVO" });
  assert.deepEqual(JSON.parse(solicitudes[12].opciones.body), { estado: "CONFIRMADO" });
  assert.deepEqual(JSON.parse(solicitudes[19].opciones.body), { leido: true });
});

test("panel activo no referencia APIs ni scripts administrativos antiguos", () => {
  const html = readFileSync(new URL("../admin.html", import.meta.url), "utf8");
  const js = readFileSync(new URL("../js/admin.js", import.meta.url), "utf8");
  for (const obsoleto of [
    "clientes-admin.js", "mensajes-admin.js", "personalizaciones-admin.js", "dashboard-admin.js",
    "productos.js", "pedidos.js", "/clientes", "/personalizaciones", "/estadisticas/dashboard",
    "pendiente_cotizacion", "cotizado", "idRol"
  ]) {
    assert.equal(html.includes(obsoleto) || js.includes(obsoleto), false, `No debe permanecer ${obsoleto}`);
  }
  assert.equal(html.includes("Enviar correo"), false);
  assert.equal(html.includes("Enviar cupón"), false);
});
