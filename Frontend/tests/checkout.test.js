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

function moduloCheckout() {
  const window = {
    PastelarteUtils: { validarImagenReferencia() {} }
  };
  vm.runInContext(
    readFileSync(new URL("../js/checkout.js", import.meta.url), "utf8"),
    vm.createContext({ window, document: { addEventListener() {} }, localStorage: new MemoriaLocalStorage(), Number, String, Set, Error, JSON })
  );
  return window.PastelarteCheckout;
}

function lineas() {
  return [{
    idProducto: 8,
    idProductoPorcion: 24,
    cantidad: 2,
    nombre: "Selva Negra",
    precioBaseEstimado: 45000,
    precioUnitarioEstimado: 60000,
    subtotal: 120000,
    total: 120000,
    estado: "ACTIVO",
    personalizacion: {
      tamano: "12 porciones",
      sabor: "Chocolate",
      tipoDecoracion: "PREMIUM",
      mensaje: "Feliz día",
      descripcion: "Flores rosadas",
      imagen: "personalizaciones/uuid.webp",
      costoExtraEstimado: 15000
    }
  }];
}

function carritoFalso(datos = lineas()) {
  let contenido = datos;
  let vaciados = 0;
  return {
    obtener: () => contenido,
    vaciar: () => { contenido = []; vaciados += 1; },
    vaciados: () => vaciados
  };
}

function entrega() {
  return {
    nombreReceptor: "Ana Receptora",
    telefonoEntrega: "3001234567",
    direccionEntrega: "Calle 10 # 20-30",
    ciudadEntrega: "Cali",
    barrioEntrega: "San Fernando",
    observacionesEntrega: "Tocar el timbre"
  };
}

test("carrito V2 se transforma al DTO exacto sin precios, propietario ni estados", () => {
  const checkout = moduloCheckout();
  const solicitud = checkout.construirSolicitud(lineas(), "nequi", "ABC-123", entrega());
  assert.deepEqual(JSON.parse(JSON.stringify(solicitud)), {
    metodoPagoCodigo: "NEQUI",
    referencia: "ABC-123",
    ...entrega(),
    detalles: [{
      idProducto: 8,
      idProductoPorcion: 24,
      cantidad: 2,
      personalizacion: {
        tamano: "12 porciones",
        sabor: "Chocolate",
        tipoDecoracion: "PREMIUM",
        mensaje: "Feliz día",
        descripcion: "Flores rosadas",
        imagen: "personalizaciones/uuid.webp"
      }
    }]
  });
  const serializado = JSON.stringify(solicitud);
  for (const prohibido of ["idUsuario", "idCliente", "precio", "subtotal", "total", "costoExtra", "estado", "fecha", "rol"]) {
    assert.equal(serializado.includes(prohibido), false, `No debe enviarse ${prohibido}`);
  }
});

test("datos de entrega obligatorios se validan antes de construir checkout", () => {
  const checkout = moduloCheckout();
  assert.throws(() => checkout.construirSolicitud(lineas(), "EFECTIVO", null, { ...entrega(), ciudadEntrega: " " }), /ciudad/i);
  assert.deepEqual(JSON.parse(JSON.stringify(checkout.datosEntrega(entrega()))), entrega());
});

test("checkout presenta datos de entrega y exige confirmación separada antes de crear", () => {
  const html = readFileSync(new URL("../pago.html", import.meta.url), "utf8");
  const fuente = readFileSync(new URL("../js/checkout.js", import.meta.url), "utf8");
  for (const id of ["nombreReceptor", "telefonoEntrega", "direccionEntrega", "ciudadEntrega", "barrioEntrega", "observacionesEntrega", "confirmacionPedido", "btnCrearPedido"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  assert.match(fuente, /api\.usuarios\.actual\(\)/);
  assert.match(fuente, /mostrarConfirmacion/);
  assert.match(fuente, /if \(confirmacionActual\) crearPedidoConfirmado/);
});

test("EFECTIVO crea una sola vez y limpia el carrito después del éxito", async () => {
  const checkout = moduloCheckout();
  const carrito = carritoFalso();
  let llamadas = 0;
  const api = {
    pedidos: { checkout: async solicitud => { llamadas += 1; assert.equal(solicitud.metodoPagoCodigo, "EFECTIVO"); return { idPedido: 40, estado: "PENDIENTE", total: 120000, pago: { idPago: 70, estado: "PENDIENTE" } }; } },
    pagos: { subirComprobante: async () => { throw new Error("No debe llamarse"); } }
  };
  const flujo = checkout.crearFlujo({ api, carrito, storage: new MemoriaLocalStorage() });
  const resultado = await flujo.ejecutar({ metodo: "EFECTIVO", datosEntrega: entrega() });
  assert.equal(resultado.pedido.idPedido, 40);
  assert.equal(llamadas, 1);
  assert.equal(carrito.vaciados(), 1);
});

test("NEQUI crea pedido, usa idPago real, sube multipart y limpia", async () => {
  const checkout = moduloCheckout();
  const storage = new MemoriaLocalStorage();
  const carrito = carritoFalso();
  const archivo = { name: "comprobante.png" };
  let idRecibido;
  const api = {
    pedidos: { checkout: async () => ({ idPedido: 41, estado: "PENDIENTE", total: 130000, pago: { idPago: 88, estado: "PENDIENTE" } }) },
    pagos: { subirComprobante: async (idPago, recibido) => { idRecibido = idPago; assert.equal(recibido, archivo); return { idPago, estado: "PENDIENTE", comprobante: "comprobantes/uuid.png" }; } }
  };
  const flujo = checkout.crearFlujo({ api, carrito, storage });
  const resultado = await flujo.ejecutar({ metodo: "NEQUI", referencia: "REF", comprobante: archivo, datosEntrega: entrega() });
  assert.equal(idRecibido, 88);
  assert.equal(resultado.pago.comprobante, "comprobantes/uuid.png");
  assert.equal(carrito.vaciados(), 1);
  assert.equal(storage.getItem(checkout.clavePendiente), null);
});

test("doble envío concurrente comparte la operación y no duplica checkout", async () => {
  const checkout = moduloCheckout();
  const carrito = carritoFalso();
  let resolver;
  let llamadas = 0;
  const api = {
    pedidos: { checkout: () => { llamadas += 1; return new Promise(resolve => { resolver = resolve; }); } },
    pagos: { subirComprobante: async () => ({}) }
  };
  const flujo = checkout.crearFlujo({ api, carrito, storage: new MemoriaLocalStorage() });
  const primera = flujo.ejecutar({ metodo: "EFECTIVO", datosEntrega: entrega() });
  const segunda = flujo.ejecutar({ metodo: "EFECTIVO", datosEntrega: entrega() });
  assert.equal(llamadas, 1);
  resolver({ idPedido: 50, total: 1000, estado: "PENDIENTE", pago: { idPago: 51, estado: "PENDIENTE" } });
  const [uno, dos] = await Promise.all([primera, segunda]);
  assert.equal(uno.pedido.idPedido, dos.pedido.idPedido);
  assert.equal(carrito.vaciados(), 1);
});

test("fallo de comprobante conserva IDs y el reintento no crea otro pedido", async () => {
  const checkout = moduloCheckout();
  const storage = new MemoriaLocalStorage();
  const carrito = carritoFalso();
  let checkoutLlamadas = 0;
  let comprobanteLlamadas = 0;
  const api = {
    pedidos: { checkout: async () => { checkoutLlamadas += 1; return { idPedido: 60, total: 90000, estado: "PENDIENTE", pago: { idPago: 61, estado: "PENDIENTE" } }; } },
    pagos: { subirComprobante: async idPago => {
      comprobanteLlamadas += 1;
      assert.equal(idPago, 61);
      if (comprobanteLlamadas === 1) throw new Error("Fallo de red");
      return { idPago, estado: "PENDIENTE", comprobante: "comprobantes/reintento.webp" };
    } }
  };
  const flujo = checkout.crearFlujo({ api, carrito, storage });
  await assert.rejects(flujo.ejecutar({ metodo: "NEQUI", comprobante: { name: "uno.webp" }, datosEntrega: entrega() }), error => {
    assert.equal(error.pedidoCreado.idPedido, 60);
    return true;
  });
  assert.equal(carrito.vaciados(), 1);
  assert.deepEqual(JSON.parse(storage.getItem(checkout.clavePendiente)), {
    idPedido: 60, idPago: 61, total: 90000, estado: "PENDIENTE", estadoPago: "PENDIENTE"
  });

  const resultado = await flujo.ejecutar({ metodo: "NEQUI", comprobante: { name: "dos.webp" } });
  assert.equal(resultado.reintento, true);
  assert.equal(checkoutLlamadas, 1);
  assert.equal(comprobanteLlamadas, 2);
  assert.equal(storage.getItem(checkout.clavePendiente), null);
});

test("fallo de checkout conserva el carrito", async () => {
  const checkout = moduloCheckout();
  const carrito = carritoFalso();
  const api = {
    pedidos: { checkout: async () => { throw new Error("Solicitud inválida"); } },
    pagos: { subirComprobante: async () => ({}) }
  };
  const flujo = checkout.crearFlujo({ api, carrito, storage: new MemoriaLocalStorage() });
  await assert.rejects(flujo.ejecutar({ metodo: "EFECTIVO", datosEntrega: entrega() }), /Solicitud inválida/);
  assert.equal(carrito.vaciados(), 0);
  assert.equal(carrito.obtener().length, 1);
});

test("API de comprobante usa multipart, Bearer e idPago real", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-checkout");
  let solicitud;
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData, Blob,
    CustomEvent: class {},
    fetch: async (url, opciones) => {
      solicitud = { url, opciones };
      return new Response(JSON.stringify({ idPago: 91, comprobante: "comprobantes/uuid.jpg" }), { status: 200, headers: { "content-type": "application/json" } });
    }
  }));
  await window.PastelarteApi.pagos.subirComprobante(91, new Blob(["jpg"], { type: "image/jpeg" }));
  assert.equal(solicitud.url, "http://localhost:8080/api/pagos/91/comprobante");
  assert.equal(solicitud.opciones.headers.get("Authorization"), "Bearer jwt-checkout");
  assert.ok(solicitud.opciones.body instanceof FormData);
  assert.equal(solicitud.opciones.headers.has("Content-Type"), false);
});

test("401 limpia solo la sesión y conserva el carrito V2", async () => {
  const storage = new MemoriaLocalStorage();
  storage.setItem("pastelarte_token", "jwt-expirado");
  storage.setItem("pastelarte_usuario", JSON.stringify({ nombre: "Ana" }));
  storage.setItem("pastelarte_carrito_v2", JSON.stringify(lineas()));
  const window = { PastelarteConfig: { apiBaseUrl: "http://localhost:8080/api" }, dispatchEvent() {} };
  vm.runInContext(readFileSync(new URL("../js/api.js", import.meta.url), "utf8"), vm.createContext({
    window, localStorage: storage, Headers, FormData,
    CustomEvent: class {},
    fetch: async () => new Response(JSON.stringify({ mensaje: "Token expirado" }), { status: 401, headers: { "content-type": "application/json" } })
  }));
  await assert.rejects(window.PastelarteApi.pedidos.checkout({}), error => error.estado === 401);
  assert.equal(storage.getItem("pastelarte_token"), null);
  assert.equal(storage.getItem("pastelarte_usuario"), null);
  assert.notEqual(storage.getItem("pastelarte_carrito_v2"), null);
});
