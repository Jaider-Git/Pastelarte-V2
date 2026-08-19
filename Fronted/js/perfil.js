(function () {
  "use strict";

  const ESTADOS_PEDIDO = Object.freeze({
    PENDIENTE: "Pendiente",
    CONFIRMADO: "Confirmado",
    EN_PREPARACION: "En preparación",
    LISTO: "Listo para entregar",
    ENTREGADO: "Entregado",
    CANCELADO: "Cancelado"
  });
  const ESTADOS_PAGO = Object.freeze({
    PENDIENTE: "Pendiente",
    PAGADO: "Pagado",
    RECHAZADO: "Rechazado"
  });

  function etiquetaEstado(tipo, estado) {
    const mapa = tipo === "pago" ? ESTADOS_PAGO : ESTADOS_PEDIDO;
    return mapa[estado] || String(estado || "Sin estado").replaceAll("_", " ");
  }

  function datosActualizacion(datos) {
    return {
      nombre: String(datos.nombre || "").trim(),
      direccion: String(datos.direccion || "").trim() || null,
      telefono: String(datos.telefono || "").trim() || null
    };
  }

  function necesitaComprobante(pedido) {
    const pago = pedido?.pago;
    if (!pago?.idPago || pago.metodoPagoCodigo !== "NEQUI") return false;
    return pago.estado === "RECHAZADO" || (pago.estado === "PENDIENTE" && !pago.comprobante);
  }

  function tienePersonalizacion(detalle) {
    return Boolean(detalle && [
      detalle.tamano, detalle.sabor, detalle.tipoDecoracion, detalle.mensaje,
      detalle.descripcion, detalle.imagen, detalle.costoExtra
    ].some(valor => valor !== null && valor !== undefined && valor !== ""));
  }

  function crearDatosEntrega(pedido) {
    const utils = window.PastelarteUtils;
    const bloque = document.createElement("section");
    bloque.className = "entrega-pedido";
    bloque.appendChild(utils.crearElementoSeguro("h3", "Datos históricos de entrega"));
    const datos = document.createElement("dl");
    [
      ["Receptor", pedido.nombreReceptor], ["Teléfono", pedido.telefonoEntrega],
      ["Dirección", pedido.direccionEntrega], ["Ciudad", pedido.ciudadEntrega],
      ["Barrio o sector", pedido.barrioEntrega], ["Observaciones", pedido.observacionesEntrega]
    ].filter(([, valor]) => valor).forEach(([termino, valor]) => {
      datos.append(utils.crearElementoSeguro("dt", termino), utils.crearElementoSeguro("dd", valor));
    });
    bloque.appendChild(datos);
    return bloque;
  }

  async function reenviarComprobante(api, idPago, archivo) {
    if (!idPago) throw new Error("El pago no tiene un identificador válido.");
    return api.pagos.subirComprobante(idPago, archivo);
  }

  function formatearFecha(valor) {
    if (!valor) return "Sin fecha";
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? String(valor) : new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(fecha);
  }

  function iniciarPagina() {
    const api = window.PastelarteApi;
    const utils = window.PastelarteUtils;
    const formulario = document.getElementById("formPerfil");
    if (!formulario) return;
    const estadoPerfil = document.getElementById("estadoPerfil");
    const lista = document.getElementById("listaPedidos");
    const estadoPedidos = document.getElementById("estadoPedidos");
    const detallePanel = document.getElementById("detallePedido");
    const modalDetalle = document.getElementById("modalDetallePedido");
    const tituloDetalle = document.getElementById("tituloDetallePedido");
    let pedidos = [];
    let productosCatalogo = null;
    const detallesPedidos = new Map();

    function crearEstado(estado, tipo) {
      const etiqueta = window.PastelarteUtils.crearElementoSeguro("span", etiquetaEstado(tipo, estado), `estado estado--${String(estado || "").toLowerCase()}`);
      etiqueta.dataset.estado = estado || "";
      return etiqueta;
    }

    function completarFormulario(usuario) {
      document.getElementById("nombrePerfil").value = usuario.nombre || "";
      document.getElementById("correoPerfil").value = usuario.correo || "";
      document.getElementById("direccionPerfil").value = usuario.direccion || "";
      document.getElementById("telefonoPerfil").value = usuario.telefono || "";
      document.getElementById("rolPerfil").textContent = usuario.rol === "ADMIN" ? "Administrador" : "Cliente";
    }

    async function cargarPerfil() {
      utils.establecerMensaje(estadoPerfil, "Cargando perfil…", "info");
      try {
        const usuario = await api.usuarios.actual();
        completarFormulario(usuario);
        api.actualizarUsuario(usuario);
        utils.establecerMensaje(estadoPerfil, "");
      } catch (error) {
        utils.establecerMensaje(estadoPerfil, error.message || "No fue posible cargar el perfil.", "error");
      }
    }

    async function actualizarPerfil(evento) {
      evento.preventDefault();
      const boton = document.getElementById("btnGuardarPerfil");
      const datos = datosActualizacion({
        nombre: document.getElementById("nombrePerfil").value,
        direccion: document.getElementById("direccionPerfil").value,
        telefono: document.getElementById("telefonoPerfil").value
      });
      boton.disabled = true;
      utils.establecerMensaje(estadoPerfil, "Guardando cambios…", "info");
      try {
        const usuario = await api.usuarios.actualizarActual(datos);
        completarFormulario(usuario);
        api.actualizarUsuario(usuario);
        utils.establecerMensaje(estadoPerfil, "Perfil actualizado correctamente.", "success");
      } catch (error) {
        utils.establecerMensaje(estadoPerfil, error.message || "No fue posible actualizar el perfil.", "error");
      } finally {
        boton.disabled = false;
      }
    }

    function crearResumenPedido(pedido) {
      const articulo = document.createElement("article");
      articulo.className = "pedido-item";
      const cabecera = document.createElement("div");
      cabecera.className = "pedido-cabecera";
      cabecera.append(
        utils.crearElementoSeguro("h3", `Pedido #${pedido.idPedido}`),
        crearEstado(pedido.estado, "pedido")
      );
      const datos = document.createElement("dl");
      [
        ["Fecha", formatearFecha(pedido.fecha)],
        ["Total", utils.formatearMoneda(pedido.total)],
        ["Método", pedido.pago?.metodoPagoCodigo || "Sin pago"],
        ["Estado del pago", etiquetaEstado("pago", pedido.pago?.estado)]
      ].forEach(([termino, valor]) => {
        datos.append(utils.crearElementoSeguro("dt", termino), utils.crearElementoSeguro("dd", valor));
      });
      const boton = utils.crearElementoSeguro("button", "Ver detalle", "btn-ver-detalle");
      boton.type = "button";
      boton.addEventListener("click", () => cargarDetalle(pedido.idPedido, boton));
      articulo.append(cabecera, datos, boton);
      return articulo;
    }

    function renderPedidos() {
      lista.replaceChildren();
      if (!pedidos.length) {
        lista.appendChild(utils.crearElementoSeguro("p", "Aún no tienes pedidos registrados.", "estado-vacio"));
        return;
      }
      pedidos
        .slice()
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
        .forEach(pedido => lista.appendChild(crearResumenPedido(pedido)));
    }

    async function cargarPedidos() {
      utils.establecerMensaje(estadoPedidos, "Cargando tus pedidos…", "info");
      try {
        const respuesta = await api.pedidos.listarMios();
        pedidos = Array.isArray(respuesta) ? respuesta : [];
        renderPedidos();
        utils.establecerMensaje(estadoPedidos, "");
      } catch (error) {
        lista.replaceChildren();
        utils.establecerMensaje(estadoPedidos, error.message || "No fue posible cargar tus pedidos.", "error");
      }
    }

    async function cargarCatalogoParaPorciones() {
      if (productosCatalogo) return productosCatalogo;
      try {
        productosCatalogo = await api.productos.listar();
      } catch {
        productosCatalogo = [];
      }
      return productosCatalogo;
    }

    function nombrePorcion(detalle) {
      const producto = productosCatalogo?.find(item => item.idProducto === detalle.idProducto);
      const porcion = producto?.porciones?.find(item => item.idProductoPorcion === detalle.idProductoPorcion);
      return porcion ? `${porcion.porciones} porciones` : `Opción histórica #${detalle.idProductoPorcion}`;
    }

    function crearPersonalizacion(detalle) {
      const bloque = document.createElement("div");
      bloque.className = "personalizacion-detalle";
      bloque.appendChild(utils.crearElementoSeguro("h4", "Personalización"));
      const campos = [
        ["Tamaño", detalle.tamano], ["Sabor", detalle.sabor],
        ["Decoración", detalle.tipoDecoracion ? detalle.tipoDecoracion.replaceAll("_", " ") : null],
        ["Mensaje", detalle.mensaje], ["Descripción", detalle.descripcion],
        ["Costo extra histórico", detalle.costoExtra == null ? null : utils.formatearMoneda(detalle.costoExtra)]
      ];
      campos.filter(([, valor]) => valor !== null && valor !== undefined && valor !== "").forEach(([nombre, valor]) => {
        const parrafo = document.createElement("p");
        parrafo.append(utils.crearElementoSeguro("strong", `${nombre}: `), document.createTextNode(String(valor)));
        bloque.appendChild(parrafo);
      });
      if (detalle.imagen) bloque.appendChild(utils.crearElementoSeguro("p", "Imagen de referencia privada adjunta."));
      return bloque;
    }

    function crearDetalleProducto(detalle) {
      const articulo = document.createElement("article");
      articulo.className = "producto-pedido";
      articulo.appendChild(utils.crearElementoSeguro("h4", detalle.nombreProducto || `Producto #${detalle.idProducto}`));
      const datos = document.createElement("dl");
      [
        ["Cantidad", detalle.cantidad],
        ["Porción", detalle.idProductoPorcion ? nombrePorcion(detalle) : "Sin porción"],
        ["Precio unitario histórico", utils.formatearMoneda(detalle.precioUnitario)],
        ["Subtotal histórico", utils.formatearMoneda(detalle.subtotal)]
      ].forEach(([termino, valor]) => datos.append(utils.crearElementoSeguro("dt", termino), utils.crearElementoSeguro("dd", valor)));
      articulo.appendChild(datos);
      if (tienePersonalizacion(detalle)) articulo.appendChild(crearPersonalizacion(detalle));
      return articulo;
    }

    function limpiarPendienteCheckout(idPago) {
      const clave = window.PastelarteCheckout?.clavePendiente || "pastelarte_nequi_pendiente_v2";
      try {
        const pendiente = JSON.parse(localStorage.getItem(clave) || "null");
        if (pendiente?.idPago === idPago) localStorage.removeItem(clave);
      } catch { localStorage.removeItem(clave); }
    }

    function crearReenvio(pedido) {
      const formularioReenvio = document.createElement("form");
      formularioReenvio.className = "reenvio-comprobante";
      formularioReenvio.appendChild(utils.crearElementoSeguro("h3", pedido.pago.estado === "RECHAZADO" ? "Enviar un nuevo comprobante" : "Adjuntar comprobante pendiente"));
      formularioReenvio.appendChild(utils.crearElementoSeguro("p", "El pedido ya existe. Esta acción solo actualiza el comprobante de su pago Nequi."));
      const archivo = document.createElement("input");
      archivo.type = "file";
      archivo.accept = "image/jpeg,image/png,image/webp";
      archivo.required = true;
      archivo.setAttribute("aria-label", `Comprobante para el pedido ${pedido.idPedido}`);
      const boton = utils.crearElementoSeguro("button", "Enviar comprobante", "btn-reenviar");
      boton.type = "submit";
      const estado = document.createElement("p");
      estado.className = "mensaje-formulario";
      estado.hidden = true;
      estado.setAttribute("aria-live", "polite");
      formularioReenvio.append(archivo, boton, estado);
      formularioReenvio.addEventListener("submit", async evento => {
        evento.preventDefault();
        try {
          utils.validarImagenReferencia(archivo.files[0]);
        } catch (error) {
          utils.establecerMensaje(estado, error.message, "error");
          return;
        }
        boton.disabled = true;
        utils.establecerMensaje(estado, "Enviando comprobante…", "info");
        try {
          await reenviarComprobante(api, pedido.pago.idPago, archivo.files[0]);
          limpiarPendienteCheckout(pedido.pago.idPago);
          utils.establecerMensaje(estado, "Comprobante recibido. Actualizando el pedido…", "success");
          await cargarPedidos();
          detallesPedidos.delete(pedido.idPedido);
          await cargarDetalle(pedido.idPedido, null, true);
        } catch (error) {
          utils.establecerMensaje(estado, error.message || "No fue posible enviar el comprobante.", "error");
          boton.disabled = false;
        }
      });
      return formularioReenvio;
    }

    function renderizarDetalle(pedido) {
      tituloDetalle.textContent = `Pedido #${pedido.idPedido}`;
      detallePanel.replaceChildren();
      const cabecera = document.createElement("div");
      cabecera.className = "detalle-cabecera";
      cabecera.appendChild(crearEstado(pedido.estado, "pedido"));
      detallePanel.appendChild(cabecera);
      detallePanel.appendChild(utils.crearElementoSeguro("p", `Fecha: ${formatearFecha(pedido.fecha)}`, "detalle-fecha"));
      detallePanel.appendChild(crearDatosEntrega(pedido));
      const productos = document.createElement("div");
      productos.className = "productos-pedido";
      (pedido.detalles || []).forEach(detalle => productos.appendChild(crearDetalleProducto(detalle)));
      detallePanel.appendChild(productos);
      const pago = document.createElement("div");
      pago.className = "pago-pedido";
      pago.append(
        utils.crearElementoSeguro("h3", "Pago"),
        utils.crearElementoSeguro("p", `Método: ${pedido.pago?.metodoPagoCodigo || "Sin pago"}`),
        utils.crearElementoSeguro("p", `Estado: ${etiquetaEstado("pago", pedido.pago?.estado)}`),
        utils.crearElementoSeguro("strong", `Total: ${utils.formatearMoneda(pedido.total)}`)
      );
      detallePanel.appendChild(pago);
      if (necesitaComprobante(pedido)) detallePanel.appendChild(crearReenvio(pedido));
    }

    async function cargarDetalle(idPedido, activador, forzar = false) {
      tituloDetalle.textContent = `Pedido #${idPedido}`;
      detallePanel.replaceChildren(utils.crearElementoSeguro("p", "Cargando detalle…", "estado-cargando"));
      window.PastelarteModal.abrir(modalDetalle, activador);
      try {
        const resumenDisponible = pedidos.find(pedido => pedido.idPedido === idPedido && Array.isArray(pedido.detalles));
        const pedido = !forzar && (detallesPedidos.get(idPedido) || resumenDisponible)
          || await api.pedidos.obtener(idPedido);
        detallesPedidos.set(idPedido, pedido);
        await cargarCatalogoParaPorciones();
        renderizarDetalle(pedido);
      } catch (error) {
        detallePanel.replaceChildren(utils.crearElementoSeguro("p", error.message || "No fue posible cargar el detalle.", "estado-error"));
      }
    }

    formulario.addEventListener("submit", actualizarPerfil);
    cargarPerfil();
    cargarPedidos();
  }

  window.PastelartePerfil = Object.freeze({
    estadosPedido: ESTADOS_PEDIDO,
    estadosPago: ESTADOS_PAGO,
    etiquetaEstado,
    datosActualizacion,
    necesitaComprobante,
    tienePersonalizacion,
    reenviarComprobante
  });
  document.addEventListener("DOMContentLoaded", iniciarPagina);
})();
