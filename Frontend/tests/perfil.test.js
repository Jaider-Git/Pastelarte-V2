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

test("filtra pedidos cargados por ID, estado y rango inclusivo de fechas", () => {
  const perfil = cargarPerfil();
  const pedidos = [
    { idPedido: 101, numeroPedidoCliente: 1, estado: "PENDIENTE", fecha: "2026-08-01T09:30:00" },
    { idPedido: 102, numeroPedidoCliente: 2, estado: "ENTREGADO", fecha: "2026-08-15T13:00:00" },
    { idPedido: 210, numeroPedidoCliente: 3, estado: "ENTREGADO", fecha: "2026-08-31T18:45:00" },
    { idPedido: 310, numeroPedidoCliente: 4, estado: "CANCELADO", fecha: "2026-09-02T10:00:00" }
  ];

  assert.deepEqual(perfil.filtrarPedidosHistorial(pedidos, { idPedido: "#1" }).map(item => item.idPedido), [101]);
  assert.deepEqual(perfil.filtrarPedidosHistorial(pedidos, { idPedido: "101" }), []);
  assert.deepEqual(perfil.filtrarPedidosHistorial(pedidos, { estado: "ENTREGADO" }).map(item => item.idPedido), [102, 210]);
  assert.deepEqual(perfil.filtrarPedidosHistorial(pedidos, { desde: "2026-08-01", hasta: "2026-08-31" }).map(item => item.idPedido), [101, 102, 210]);
  assert.deepEqual(perfil.filtrarPedidosHistorial(pedidos, { idPedido: "3", estado: "ENTREGADO", desde: "2026-08-15", hasta: "2026-08-31" }).map(item => item.idPedido), [210]);
  assert.deepEqual(perfil.filtrarPedidosHistorial(pedidos, {}), pedidos);
  assert.deepEqual(pedidos.map(item => item.numeroPedidoCliente), [1, 2, 3, 4]);
  assert.equal(perfil.numeroPedidoVisible({ idPedido: 99, numeroPedidoCliente: 2 }), 2);
  assert.equal(perfil.fechaPedidoEnRango("2026-08-15T00:00:00", "2026-08-15", "2026-08-15"), true);
});

test("recompra usa catálogo y precios actuales, omite no disponibles y no reutiliza imagen privada", () => {
  const perfil = cargarPerfil();
  const pedido = {
    detalles: [
      { idProducto: 1, idProductoPorcion: 11, nombreProducto: "Pastel anterior", cantidad: 2, precioUnitario: 1, subtotal: 2, sabor: "Vainilla", tipoDecoracion: "PREMIUM", mensaje: "Feliz día", descripcion: "Flores", imagen: "personalizaciones/privada.png", costoExtra: 1 },
      { idProducto: 2, idProductoPorcion: 21, nombreProducto: "Postre anterior", cantidad: 1, precioUnitario: 5, subtotal: 5 },
      { idProducto: 3, idProductoPorcion: 31, nombreProducto: "Producto inactivo", cantidad: 1 },
      { idProducto: 1, idProductoPorcion: 12, nombreProducto: "Porción inactiva", cantidad: 1 }
    ]
  };
  const catalogo = [
    { idProducto: 1, nombre: "Pastel vigente", estado: "ACTIVO", precioBase: 60000, imagen: "imagen/actual.jpg", porciones: [
      { idProductoPorcion: 11, porciones: 12, precioAdicional: 10000, estado: "ACTIVO" },
      { idProductoPorcion: 12, porciones: 20, precioAdicional: 20000, estado: "INACTIVO" }
    ] },
    { idProducto: 2, nombre: "Postre vigente", estado: "ACTIVO", precioBase: 18000, imagen: "imagen/postre.jpg", porciones: [
      { idProductoPorcion: 21, porciones: 6, precioAdicional: 2000, estado: "ACTIVO" }
    ] },
    { idProducto: 3, nombre: "Producto inactivo", estado: "INACTIVO", precioBase: 30000, porciones: [
      { idProductoPorcion: 31, porciones: 8, precioAdicional: 0, estado: "ACTIVO" }
    ] }
  ];

  const resultado = perfil.prepararRecompra(pedido, catalogo);
  assert.equal(resultado.lineas.length, 2);
  assert.equal(resultado.omitidos.length, 2);
  assert.equal(resultado.lineas[0].precioBaseEstimado, 60000);
  assert.equal(resultado.lineas[0].porcion.precioAdicional, 10000);
  assert.equal(resultado.lineas[0].personalizacion.costoExtraEstimado, 15000);
  assert.equal(resultado.lineas[0].personalizacion.imagen, null);
  assert.match(resultado.avisos.join(" "), /imagen privada anterior no se reutilizó/);
  assert.equal(resultado.lineas[1].cantidad, 1);
});

test("agregar recompra conserva el carrito y procesa cada línea de forma independiente", () => {
  const perfil = cargarPerfil();
  const recibidas = [];
  const carrito = {
    agregar(linea) {
      if (linea.idProducto === 2) throw new Error("porción no válida");
      recibidas.push(linea);
    },
    vaciar() { throw new Error("la recompra no debe vaciar el carrito"); }
  };
  const resultado = perfil.agregarRecompraAlCarrito({
    lineas: [
      { idProducto: 1, nombre: "Pastel", cantidad: 2 },
      { idProducto: 2, nombre: "Postre", cantidad: 1 }
    ],
    omitidos: ["Otro producto: no disponible."],
    avisos: []
  }, carrito);
  assert.equal(recibidas.length, 1);
  assert.equal(resultado.agregados.length, 1);
  assert.equal(resultado.omitidos.length, 2);
});

test("los controles del historial filtran localmente y conservan Ver detalle", () => {
  const html = readFileSync(new URL("../perfil.html", import.meta.url), "utf8");
  const fuente = readFileSync(new URL("../js/perfil.js", import.meta.url), "utf8");
  for (const id of ["buscarPedidoId", "filtroEstadoPedidoPerfil", "pedidosPerfilDesde", "pedidosPerfilHasta", "limpiarFiltrosPedidosPerfil", "resumenPedidosPerfil"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(fuente, /buscarPedidoId\.addEventListener\("input", renderPedidos\)/);
  assert.match(fuente, /limpiarFiltrosPedidos\.addEventListener\("click"/);
  assert.match(fuente, /No encontramos pedidos con estos filtros\./);
  assert.match(fuente, /cargarDetalle\(pedido\.idPedido, boton\)/);
  assert.match(fuente, /`Pedido #\$\{numeroPedidoVisible\(pedido\)\}`/);
  assert.equal((fuente.match(/api\.pedidos\.listarMios\(\)/g) || []).length, 1);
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

test("capa API consulta ocultos y cambia visibilidad con PATCH autenticado", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-visibilidad");
  const solicitudes = [];
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData,
    CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitudes.push({ url, opciones });
      return new Response(JSON.stringify(url.endsWith("/ocultos") ? [] : { idPedido: 44 }), { status: 200, headers: { "content-type": "application/json" } });
    }
  }));
  await window.PastelarteApi.pedidos.listarMiosOcultos();
  await window.PastelarteApi.pedidos.ocultar(44);
  await window.PastelarteApi.pedidos.mostrar(44);
  assert.deepEqual(solicitudes.map(item => [item.url, item.opciones.method || "GET"]), [
    ["http://localhost:8080/api/pedidos/mis-pedidos/ocultos", "GET"],
    ["http://localhost:8080/api/pedidos/44/ocultar", "PATCH"],
    ["http://localhost:8080/api/pedidos/44/mostrar", "PATCH"]
  ]);
  solicitudes.forEach(item => assert.equal(item.opciones.headers.get("Authorization"), "Bearer jwt-visibilidad"));
});

test("perfil alterna Mis pedidos y Pedidos ocultos sin mostrar ambas listas simultáneamente", () => {
  const html = readFileSync(new URL("../perfil.html", import.meta.url), "utf8");
  const fuente = readFileSync(new URL("../js/perfil.js", import.meta.url), "utf8");
  for (const id of ["vistaMisPedidos", "vistaPedidosOcultos", "verPedidosOcultos", "volverMisPedidos", "listaPedidosOcultos", "resumenPedidosOcultos", "resultadoRecompra"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /id="vistaPedidosOcultos"[^>]*hidden/);
  assert.match(html, /← Volver a Mis pedidos/);
  assert.match(fuente, /verPedidosOcultos\.textContent = cantidad/);
  assert.match(fuente, /vistaMisPedidos\.hidden = mostrarOcultos/);
  assert.match(fuente, /vistaPedidosOcultos\.hidden = !mostrarOcultos/);
  assert.match(fuente, /verPedidosOcultos\.addEventListener\("click", \(\) => cambiarVistaPedidos\(true\)\)/);
  assert.match(fuente, /volverMisPedidos\.addEventListener\("click", \(\) => cambiarVistaPedidos\(false\)\)/);
  assert.match(fuente, /No tienes pedidos ocultos\./);
  assert.match(fuente, /Este pedido se ocultará de tu historial principal\. Podrás restaurarlo después\./);
  assert.match(fuente, /"Volver a comprar"/);
  assert.match(fuente, /window\.PastelarteCarrito/);
  assert.doesNotMatch(fuente, /PastelarteCarrito\.vaciar/);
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
