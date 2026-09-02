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
  const COSTOS_DECORACION = Object.freeze({
    NINGUNA: 0,
    BASICA: 5000,
    ESPECIAL: 10000,
    PREMIUM: 15000,
    DISENO_COMPLETO: 20000
  });

  function etiquetaEstado(tipo, estado) {
    const mapa = tipo === "pago" ? ESTADOS_PAGO : ESTADOS_PEDIDO;
    return mapa[estado] || String(estado || "Sin estado").replaceAll("_", " ");
  }

  function fechaPedidoEnRango(valor, desde, hasta) {
    const fecha = String(valor || "").slice(0, 10);
    if (!fecha) return !desde && !hasta;
    return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
  }

  function numeroPedidoVisible(pedido) {
    return pedido?.numeroPedidoCliente ?? pedido?.idPedido ?? "";
  }

  function filtrarPedidosHistorial(lista, filtros = {}) {
    const consultaId = String(filtros.idPedido || "").trim().replace(/^#\s*/, "");
    return (lista || []).filter(pedido =>
      (!consultaId || String(numeroPedidoVisible(pedido)).includes(consultaId))
      && (!filtros.estado || pedido.estado === filtros.estado)
      && fechaPedidoEnRango(pedido.fecha, filtros.desde, filtros.hasta)
    );
  }

  function prepararRecompra(pedido, catalogo) {
    const productos = Array.isArray(catalogo) ? catalogo : [];
    const resultado = { lineas: [], omitidos: [], avisos: [] };
    (pedido?.detalles || []).forEach(detalle => {
      const nombreHistorico = detalle.nombreProducto || `Producto #${detalle.idProducto}`;
      const producto = productos.find(item => Number(item.idProducto) === Number(detalle.idProducto));
      if (!producto || producto.estado !== "ACTIVO") {
        resultado.omitidos.push(`${nombreHistorico}: el producto ya no está disponible.`);
        return;
      }
      const porcion = (producto.porciones || []).find(item =>
        Number(item.idProductoPorcion) === Number(detalle.idProductoPorcion)
        && item.estado === "ACTIVO"
      );
      if (!porcion) {
        resultado.omitidos.push(`${producto.nombre}: la porción anterior ya no está disponible.`);
        return;
      }

      let personalizacion = null;
      if (tienePersonalizacion(detalle)) {
        const tipoHistorico = String(detalle.tipoDecoracion || "NINGUNA").toUpperCase();
        const tipoDecoracion = Object.hasOwn(COSTOS_DECORACION, tipoHistorico) ? tipoHistorico : "NINGUNA";
        if (tipoDecoracion !== tipoHistorico) {
          resultado.avisos.push(`${producto.nombre}: revisa nuevamente el tipo de decoración.`);
        }
        if (detalle.imagen) {
          resultado.avisos.push(`${producto.nombre}: la imagen privada anterior no se reutilizó; adjunta una nueva si la necesitas.`);
        }
        personalizacion = {
          tamano: `${porcion.porciones} porciones`,
          sabor: String(detalle.sabor || "").trim(),
          tipoDecoracion,
          mensaje: String(detalle.mensaje || "").trim(),
          descripcion: String(detalle.descripcion || "").trim(),
          imagen: null,
          costoExtraEstimado: COSTOS_DECORACION[tipoDecoracion]
        };
      }

      resultado.lineas.push({
        idProducto: producto.idProducto,
        idProductoPorcion: porcion.idProductoPorcion,
        cantidad: Math.max(1, Math.trunc(Number(detalle.cantidad) || 1)),
        nombre: producto.nombre,
        imagen: producto.imagen,
        precioBaseEstimado: Number(producto.precioBase) || 0,
        porcion: {
          porciones: porcion.porciones,
          precioAdicional: Number(porcion.precioAdicional) || 0
        },
        personalizacion
      });
    });
    return resultado;
  }

  function agregarRecompraAlCarrito(preparacion, carrito) {
    const resultado = {
      agregados: [],
      omitidos: [...(preparacion?.omitidos || [])],
      avisos: [...(preparacion?.avisos || [])]
    };
    (preparacion?.lineas || []).forEach(linea => {
      try {
        carrito.agregar(linea);
        resultado.agregados.push(`${linea.nombre} (${linea.cantidad})`);
      } catch (error) {
        resultado.omitidos.push(`${linea.nombre}: ${error.message || "no pudo agregarse al carrito."}`);
      }
    });
    return resultado;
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
    const buscarPedidoId = document.getElementById("buscarPedidoId");
    const filtroEstadoPedido = document.getElementById("filtroEstadoPedidoPerfil");
    const pedidosDesde = document.getElementById("pedidosPerfilDesde");
    const pedidosHasta = document.getElementById("pedidosPerfilHasta");
    const limpiarFiltrosPedidos = document.getElementById("limpiarFiltrosPedidosPerfil");
    const resumenPedidos = document.getElementById("resumenPedidosPerfil");
    const resultadoRecompra = document.getElementById("resultadoRecompra");
    const vistaMisPedidos = document.getElementById("vistaMisPedidos");
    const vistaPedidosOcultos = document.getElementById("vistaPedidosOcultos");
    const verPedidosOcultos = document.getElementById("verPedidosOcultos");
    const volverMisPedidos = document.getElementById("volverMisPedidos");
    const listaOcultos = document.getElementById("listaPedidosOcultos");
    const estadoOcultos = document.getElementById("estadoPedidosOcultos");
    const resumenOcultos = document.getElementById("resumenPedidosOcultos");
    const detallePanel = document.getElementById("detallePedido");
    const modalDetalle = document.getElementById("modalDetallePedido");
    const tituloDetalle = document.getElementById("tituloDetallePedido");
    let pedidos = [];
    let pedidosOcultos = [];
    let mostrandoOcultos = false;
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

    function crearResumenPedido(pedido, oculto = false) {
      const articulo = document.createElement("article");
      articulo.className = "pedido-item";
      const cabecera = document.createElement("div");
      cabecera.className = "pedido-cabecera";
      cabecera.append(
        utils.crearElementoSeguro("h3", `Pedido #${numeroPedidoVisible(pedido)}`),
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
      const acciones = document.createElement("div");
      acciones.className = "pedido-acciones";
      const boton = utils.crearElementoSeguro("button", "Ver detalle", "btn-ver-detalle");
      boton.type = "button";
      boton.addEventListener("click", () => cargarDetalle(pedido.idPedido, boton));
      const recomprar = utils.crearElementoSeguro("button", "Volver a comprar", "btn-volver-comprar");
      recomprar.type = "button";
      recomprar.addEventListener("click", () => volverAComprar(pedido, recomprar));
      const visibilidad = utils.crearElementoSeguro("button", oculto ? "Restaurar" : "Ocultar", "btn-visibilidad-pedido");
      visibilidad.type = "button";
      visibilidad.addEventListener("click", () => cambiarVisibilidad(pedido, !oculto, visibilidad));
      acciones.append(boton, recomprar, visibilidad);
      articulo.append(cabecera, datos, acciones);
      return articulo;
    }

    function filtrosPedidosActuales() {
      return {
        idPedido: buscarPedidoId.value,
        estado: filtroEstadoPedido.value,
        desde: pedidosDesde.value,
        hasta: pedidosHasta.value
      };
    }

    function renderPedidos() {
      lista.replaceChildren();
      if (!pedidos.length) {
        resumenPedidos.textContent = "0 pedidos encontrados.";
        lista.appendChild(utils.crearElementoSeguro("p", "Aún no tienes pedidos registrados.", "estado-vacio"));
        return;
      }
      const pedidosVisibles = filtrarPedidosHistorial(pedidos, filtrosPedidosActuales());
      resumenPedidos.textContent = `Mostrando ${pedidosVisibles.length} de ${pedidos.length} pedido(s).`;
      if (!pedidosVisibles.length) {
        lista.appendChild(utils.crearElementoSeguro("p", "No encontramos pedidos con estos filtros.", "estado-vacio"));
        return;
      }
      pedidosVisibles
        .slice()
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
        .forEach(pedido => lista.appendChild(crearResumenPedido(pedido)));
    }

    function renderPedidosOcultos() {
      listaOcultos.replaceChildren();
      resumenOcultos.textContent = `${pedidosOcultos.length} pedido${pedidosOcultos.length === 1 ? "" : "s"}`;
      if (!pedidosOcultos.length) {
        listaOcultos.appendChild(utils.crearElementoSeguro("p", "No tienes pedidos ocultos.", "estado-vacio"));
        return;
      }
      pedidosOcultos
        .slice()
        .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
        .forEach(pedido => listaOcultos.appendChild(crearResumenPedido(pedido, true)));
    }

    function actualizarAccesoOcultos() {
      const cantidad = pedidosOcultos.length;
      verPedidosOcultos.textContent = cantidad
        ? `Ver pedidos ocultos (${cantidad})`
        : "Ver pedidos ocultos";
      verPedidosOcultos.setAttribute("aria-label", cantidad
        ? `Ver ${cantidad} pedido${cantidad === 1 ? "" : "s"} oculto${cantidad === 1 ? "" : "s"}`
        : "Ver pedidos ocultos");
    }

    function cambiarVistaPedidos(mostrarOcultos) {
      mostrandoOcultos = mostrarOcultos;
      vistaMisPedidos.hidden = mostrarOcultos;
      vistaPedidosOcultos.hidden = !mostrarOcultos;
      resultadoRecompra.hidden = true;
      if (mostrarOcultos) {
        renderPedidosOcultos();
        volverMisPedidos.focus();
      } else {
        renderPedidos();
        verPedidosOcultos.focus();
      }
    }

    async function cargarPedidos() {
      utils.establecerMensaje(estadoPedidos, "Cargando tus pedidos…", "info");
      utils.establecerMensaje(estadoOcultos, "Cargando pedidos ocultos…", "info");
      try {
        const [respuesta, respuestaOcultos] = await Promise.all([
          api.pedidos.listarMios(),
          api.pedidos.listarMiosOcultos()
        ]);
        pedidos = Array.isArray(respuesta) ? respuesta : [];
        pedidosOcultos = Array.isArray(respuestaOcultos) ? respuestaOcultos : [];
        renderPedidos();
        actualizarAccesoOcultos();
        if (mostrandoOcultos) renderPedidosOcultos();
        else listaOcultos.replaceChildren();
        utils.establecerMensaje(estadoPedidos, "");
        utils.establecerMensaje(estadoOcultos, "");
      } catch (error) {
        lista.replaceChildren();
        listaOcultos.replaceChildren();
        resumenPedidos.textContent = "";
        resumenOcultos.textContent = "";
        pedidosOcultos = [];
        actualizarAccesoOcultos();
        utils.establecerMensaje(estadoPedidos, error.message || "No fue posible cargar tus pedidos.", "error");
        utils.establecerMensaje(estadoOcultos, error.message || "No fue posible cargar los pedidos ocultos.", "error");
      }
    }

    async function cambiarVisibilidad(pedido, ocultar, boton) {
      if (ocultar && !window.confirm("Este pedido se ocultará de tu historial principal. Podrás restaurarlo después.")) return;
      boton.disabled = true;
      const estadoCambio = ocultar ? estadoPedidos : estadoOcultos;
      utils.establecerMensaje(estadoCambio, ocultar ? "Ocultando pedido…" : "Restaurando pedido…", "info");
      try {
        const actualizado = ocultar
          ? await api.pedidos.ocultar(pedido.idPedido)
          : await api.pedidos.mostrar(pedido.idPedido);
        detallesPedidos.set(pedido.idPedido, actualizado);
        if (ocultar) {
          pedidos = pedidos.filter(item => item.idPedido !== pedido.idPedido);
          pedidosOcultos = [actualizado, ...pedidosOcultos.filter(item => item.idPedido !== pedido.idPedido)];
        } else {
          pedidosOcultos = pedidosOcultos.filter(item => item.idPedido !== pedido.idPedido);
          pedidos = [actualizado, ...pedidos.filter(item => item.idPedido !== pedido.idPedido)];
        }
        renderPedidos();
        actualizarAccesoOcultos();
        if (!ocultar) renderPedidosOcultos();
        utils.establecerMensaje(estadoCambio, ocultar ? "Pedido ocultado. Puedes restaurarlo cuando quieras." : "Pedido restaurado en tu historial.", "success");
      } catch (error) {
        utils.establecerMensaje(estadoCambio, error.message || "No fue posible cambiar la visibilidad del pedido.", "error");
        boton.disabled = false;
      }
    }

    function mostrarResultadoRecompra(resultado) {
      resultadoRecompra.replaceChildren();
      resultadoRecompra.hidden = false;
      resultadoRecompra.className = `resultado-recompra ${resultado.agregados.length ? "resultado-recompra--success" : "resultado-recompra--error"}`;
      resultadoRecompra.appendChild(utils.crearElementoSeguro(
        "p",
        resultado.agregados.length
          ? `${resultado.agregados.length} producto(s) del pedido se añadieron al carrito con precios actuales.`
          : "No fue posible añadir productos de este pedido al carrito."
      ));
      const novedades = [...resultado.omitidos, ...resultado.avisos];
      if (novedades.length) {
        const listaNovedades = document.createElement("ul");
        novedades.forEach(texto => listaNovedades.appendChild(utils.crearElementoSeguro("li", texto)));
        resultadoRecompra.appendChild(listaNovedades);
      }
      if (resultado.agregados.length) {
        const enlace = utils.crearElementoSeguro("a", "Revisar carrito");
        enlace.href = "carrito.html";
        resultadoRecompra.appendChild(enlace);
      }
    }

    async function volverAComprar(pedidoResumen, boton) {
      boton.disabled = true;
      resultadoRecompra.hidden = false;
      resultadoRecompra.className = "resultado-recompra";
      resultadoRecompra.replaceChildren(utils.crearElementoSeguro("p", "Revisando disponibilidad y precios actuales…"));
      try {
        const resumenCompleto = Array.isArray(pedidoResumen.detalles)
          ? pedidoResumen
          : await api.pedidos.obtener(pedidoResumen.idPedido);
        detallesPedidos.set(pedidoResumen.idPedido, resumenCompleto);
        const catalogo = await cargarCatalogoParaPorciones();
        const preparacion = prepararRecompra(resumenCompleto, catalogo);
        const resultado = agregarRecompraAlCarrito(preparacion, window.PastelarteCarrito);
        mostrarResultadoRecompra(resultado);
      } catch (error) {
        mostrarResultadoRecompra({ agregados: [], omitidos: [error.message || "No fue posible reconstruir la compra."], avisos: [] });
      } finally {
        boton.disabled = false;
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
      archivo.setAttribute("aria-label", `Comprobante para el pedido ${numeroPedidoVisible(pedido)}`);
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
      tituloDetalle.textContent = `Pedido #${numeroPedidoVisible(pedido)}`;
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
      const resumenPedido = [...pedidos, ...pedidosOcultos].find(pedido => pedido.idPedido === idPedido);
      tituloDetalle.textContent = resumenPedido ? `Pedido #${numeroPedidoVisible(resumenPedido)}` : "Detalle del pedido";
      detallePanel.replaceChildren(utils.crearElementoSeguro("p", "Cargando detalle…", "estado-cargando"));
      window.PastelarteModal.abrir(modalDetalle, activador);
      try {
        const resumenDisponible = [...pedidos, ...pedidosOcultos]
          .find(pedido => pedido.idPedido === idPedido && Array.isArray(pedido.detalles));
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
    buscarPedidoId.addEventListener("input", renderPedidos);
    filtroEstadoPedido.addEventListener("change", renderPedidos);
    pedidosDesde.addEventListener("input", renderPedidos);
    pedidosHasta.addEventListener("input", renderPedidos);
    limpiarFiltrosPedidos.addEventListener("click", () => {
      buscarPedidoId.value = "";
      filtroEstadoPedido.value = "";
      pedidosDesde.value = "";
      pedidosHasta.value = "";
      renderPedidos();
      buscarPedidoId.focus();
    });
    verPedidosOcultos.addEventListener("click", () => cambiarVistaPedidos(true));
    volverMisPedidos.addEventListener("click", () => cambiarVistaPedidos(false));
    cargarPerfil();
    cargarPedidos();
  }

  window.PastelartePerfil = Object.freeze({
    estadosPedido: ESTADOS_PEDIDO,
    estadosPago: ESTADOS_PAGO,
    etiquetaEstado,
    numeroPedidoVisible,
    fechaPedidoEnRango,
    filtrarPedidosHistorial,
    prepararRecompra,
    agregarRecompraAlCarrito,
    datosActualizacion,
    necesitaComprobante,
    tienePersonalizacion,
    reenviarComprobante
  });
  document.addEventListener("DOMContentLoaded", iniciarPagina);
})();
