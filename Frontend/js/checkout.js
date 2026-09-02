(function () {
  "use strict";

  const CLAVE_NEQUI_PENDIENTE = "pastelarte_nequi_pendiente_v2";

  function limpiarTexto(valor) {
    const texto = String(valor ?? "").trim();
    return texto || null;
  }

  function datosEntrega(datos) {
    const entrega = {
      nombreReceptor: limpiarTexto(datos?.nombreReceptor),
      telefonoEntrega: limpiarTexto(datos?.telefonoEntrega),
      direccionEntrega: limpiarTexto(datos?.direccionEntrega),
      ciudadEntrega: limpiarTexto(datos?.ciudadEntrega),
      barrioEntrega: limpiarTexto(datos?.barrioEntrega),
      observacionesEntrega: limpiarTexto(datos?.observacionesEntrega)
    };
    const obligatorios = [
      ["nombreReceptor", "Indica el nombre de quien recibe."],
      ["telefonoEntrega", "Indica un teléfono de entrega."],
      ["direccionEntrega", "Indica la dirección de entrega."],
      ["ciudadEntrega", "Indica la ciudad de entrega."]
    ];
    const faltante = obligatorios.find(([campo]) => !entrega[campo]);
    if (faltante) throw new Error(faltante[1]);
    return entrega;
  }

  function detalleCheckout(linea) {
    const detalle = {
      idProducto: Number(linea.idProducto),
      idProductoPorcion: Number(linea.idProductoPorcion),
      cantidad: Number(linea.cantidad)
    };
    if (linea.personalizacion) {
      detalle.personalizacion = {
        tamano: limpiarTexto(linea.personalizacion.tamano),
        sabor: limpiarTexto(linea.personalizacion.sabor),
        tipoDecoracion: linea.personalizacion.tipoDecoracion,
        mensaje: limpiarTexto(linea.personalizacion.mensaje),
        descripcion: limpiarTexto(linea.personalizacion.descripcion),
        imagen: limpiarTexto(linea.personalizacion.imagen)
      };
    }
    return detalle;
  }

  function construirSolicitud(lineas, metodoPagoCodigo, referencia = null, entrega = {}) {
    const metodo = String(metodoPagoCodigo || "").trim().toUpperCase();
    if (!new Set(["EFECTIVO", "NEQUI"]).has(metodo)) throw new Error("Selecciona un método de pago válido.");
    if (!Array.isArray(lineas) || !lineas.length) throw new Error("Tu carrito está vacío.");
    return {
      metodoPagoCodigo: metodo,
      referencia: limpiarTexto(referencia),
      ...datosEntrega(entrega),
      detalles: lineas.map(detalleCheckout)
    };
  }

  function leerPendiente(storage) {
    try {
      const pendiente = JSON.parse(storage.getItem(CLAVE_NEQUI_PENDIENTE) || "null");
      return pendiente?.idPedido && pendiente?.idPago ? pendiente : null;
    } catch {
      storage.removeItem(CLAVE_NEQUI_PENDIENTE);
      return null;
    }
  }

  function crearFlujo({ api, carrito, storage = localStorage }) {
    let enProceso = null;

    async function ejecutar({ metodo, referencia, comprobante, datosEntrega: entrega }) {
      if (enProceso) return enProceso;
      enProceso = (async () => {
        const pendienteExistente = leerPendiente(storage);
        if (pendienteExistente) {
          if (!comprobante) throw new Error("Selecciona el comprobante para reintentar la carga del pedido existente.");
          const pago = await api.pagos.subirComprobante(pendienteExistente.idPago, comprobante);
          storage.removeItem(CLAVE_NEQUI_PENDIENTE);
          return { pedido: pendienteExistente, pago, reintento: true };
        }

        const codigo = String(metodo || "").toUpperCase();
        if (codigo === "NEQUI") {
          if (!comprobante) throw new Error("Adjunta el comprobante de pago Nequi.");
          window.PastelarteUtils.validarImagenReferencia(comprobante);
        }

        const solicitud = construirSolicitud(carrito.obtener(), codigo, referencia, entrega);
        const pedido = await api.pedidos.checkout(solicitud);
        const idPago = pedido?.pago?.idPago;
        if (!pedido?.idPedido || !idPago) throw new Error("El backend no devolvió los identificadores del pedido y pago.");

        if (codigo === "NEQUI") {
          const pendiente = {
            idPedido: pedido.idPedido,
            idPago,
            total: pedido.total,
            estado: pedido.estado,
            estadoPago: pedido.pago.estado
          };
          storage.setItem(CLAVE_NEQUI_PENDIENTE, JSON.stringify(pendiente));
          carrito.vaciar();
          try {
            const pago = await api.pagos.subirComprobante(idPago, comprobante);
            storage.removeItem(CLAVE_NEQUI_PENDIENTE);
            return { pedido, pago, reintento: false };
          } catch (error) {
            error.pedidoCreado = pendiente;
            throw error;
          }
        }

        carrito.vaciar();
        return { pedido, pago: pedido.pago, reintento: false };
      })();

      try {
        return await enProceso;
      } finally {
        enProceso = null;
      }
    }

    return { ejecutar, pendiente: () => leerPendiente(storage), estaProcesando: () => Boolean(enProceso) };
  }

  function iniciarPagina() {
    const formulario = document.getElementById("formCheckout");
    if (!formulario) return;
    const api = window.PastelarteApi;
    const carrito = window.PastelarteCarrito;
    const utils = window.PastelarteUtils;
    const flujo = crearFlujo({ api, carrito });
    const metodoInputs = [...formulario.querySelectorAll("input[name='metodoPago']")];
    const bloqueNequi = document.getElementById("camposNequi");
    const comprobante = document.getElementById("comprobante");
    const boton = document.getElementById("btnConfirmarPedido");
    const botonCrear = document.getElementById("btnCrearPedido");
    const botonEditar = document.getElementById("btnEditarEntrega");
    const mensaje = document.getElementById("estadoCheckout");
    const resumen = document.getElementById("resumenPago");
    const resultado = document.getElementById("resultadoPedido");
    const confirmacion = document.getElementById("confirmacionPedido");
    const datosConfirmacion = document.getElementById("datosConfirmacion");
    const fieldsetEntrega = formulario.querySelector(".datos-entrega");
    let confirmacionActual = null;

    function metodoSeleccionado() {
      return metodoInputs.find(input => input.checked)?.value || "";
    }

    function mostrarResumen() {
      const pendiente = flujo.pendiente();
      const lineas = carrito.obtener();
      resumen.replaceChildren();
      if (pendiente) {
        resumen.append(
          utils.crearElementoSeguro("span", `Pedido #${pendiente.idPedido} ya creado`),
          utils.crearElementoSeguro("strong", utils.formatearMoneda(pendiente.total)),
          utils.crearElementoSeguro("small", "Solo falta adjuntar nuevamente el comprobante. No se creará otro pedido.")
        );
        bloqueNequi.hidden = false;
        fieldsetEntrega.disabled = true;
        fieldsetEntrega.hidden = true;
        confirmacion.hidden = true;
        metodoInputs.forEach(input => { input.disabled = true; input.checked = input.value === "NEQUI"; });
        boton.textContent = "Reintentar comprobante";
        return;
      }
      resumen.append(
        utils.crearElementoSeguro("span", "Total estimado"),
        utils.crearElementoSeguro("strong", utils.formatearMoneda(carrito.totalEstimado(lineas))),
        utils.crearElementoSeguro("small", "El total definitivo será el calculado por el backend.")
      );
      boton.disabled = lineas.length === 0;
    }

    function leerDatosEntrega() {
      return datosEntrega({
        nombreReceptor: document.getElementById("nombreReceptor").value,
        telefonoEntrega: document.getElementById("telefonoEntrega").value,
        direccionEntrega: document.getElementById("direccionEntrega").value,
        ciudadEntrega: document.getElementById("ciudadEntrega").value,
        barrioEntrega: document.getElementById("barrioEntrega").value,
        observacionesEntrega: document.getElementById("observacionesEntrega").value
      });
    }

    function ocultarConfirmacion() {
      if (!confirmacionActual) return;
      confirmacionActual = null;
      confirmacion.hidden = true;
      boton.hidden = false;
    }

    function mostrarConfirmacion(datos) {
      datosConfirmacion.replaceChildren();
      const direccionCompleta = [datos.direccionEntrega, datos.barrioEntrega].filter(Boolean).join(" · ");
      [
        ["Receptor", datos.nombreReceptor],
        ["Teléfono", datos.telefonoEntrega],
        ["Dirección", direccionCompleta],
        ["Ciudad", datos.ciudadEntrega],
        ["Método de pago", datos.metodo],
        ["Total estimado", utils.formatearMoneda(carrito.totalEstimado(carrito.obtener()))],
        ["Observaciones", datos.observacionesEntrega]
      ].filter(([, valor]) => valor).forEach(([termino, valor]) => {
        datosConfirmacion.append(
          utils.crearElementoSeguro("dt", termino),
          utils.crearElementoSeguro("dd", valor)
        );
      });
      confirmacionActual = datos;
      confirmacion.hidden = false;
      boton.hidden = true;
      confirmacion.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    async function precargarEntrega() {
      try {
        const usuario = await api.usuarios.actual();
        const asignarSiVacio = (id, valor) => {
          const campo = document.getElementById(id);
          if (!campo.value && valor) campo.value = valor;
        };
        asignarSiVacio("nombreReceptor", usuario.nombre);
        asignarSiVacio("telefonoEntrega", usuario.telefono);
        asignarSiVacio("direccionEntrega", usuario.direccion);
      } catch (error) {
        utils.establecerMensaje(mensaje, error.message || "No fue posible precargar tus datos de entrega.", "error");
      }
    }

    function mostrarResultado(respuesta) {
      resultado.replaceChildren();
      resultado.hidden = false;
      const pedido = respuesta.pedido;
      resumen.replaceChildren(
        utils.crearElementoSeguro("span", "Total definitivo"),
        utils.crearElementoSeguro("strong", utils.formatearMoneda(pedido.total)),
        utils.crearElementoSeguro("small", `Pedido #${pedido.idPedido} · ${pedido.estado}`)
      );
      resultado.append(
        utils.crearElementoSeguro("h2", `Pedido #${pedido.idPedido}`),
        utils.crearElementoSeguro("p", `Estado del pedido: ${pedido.estado}`),
        utils.crearElementoSeguro("p", `Estado del pago: ${respuesta.pago?.estado || pedido.estadoPago || pedido.pago?.estado}`),
        utils.crearElementoSeguro("strong", `Total definitivo: ${utils.formatearMoneda(pedido.total)}`)
      );
      if (respuesta.pago?.comprobante) {
        resultado.appendChild(utils.crearElementoSeguro("p", "Comprobante recibido para revisión."));
      }
    }

    metodoInputs.forEach(input => input.addEventListener("change", () => {
      bloqueNequi.hidden = metodoSeleccionado() !== "NEQUI";
      ocultarConfirmacion();
      utils.establecerMensaje(mensaje, "");
    }));
    comprobante.addEventListener("change", () => {
      try {
        utils.validarImagenReferencia(comprobante.files[0]);
        utils.establecerMensaje(mensaje, comprobante.files[0] ? "Comprobante listo para enviar." : "", "info");
      } catch (error) {
        comprobante.value = "";
        utils.establecerMensaje(mensaje, error.message, "error");
      }
    });

    async function crearPedidoConfirmado(datos) {
      if (flujo.estaProcesando()) return;
      boton.disabled = true;
      botonCrear.disabled = true;
      utils.establecerMensaje(mensaje, flujo.pendiente() ? "Reintentando comprobante…" : "Creando tu pedido…", "info");
      try {
        const respuesta = await flujo.ejecutar({
          metodo: datos?.metodo || metodoSeleccionado(),
          referencia: document.getElementById("referenciaPago").value,
          comprobante: comprobante.files[0],
          datosEntrega: datos
        });
        mostrarResultado(respuesta);
        utils.establecerMensaje(mensaje, respuesta.pago?.comprobante
          ? "Pedido creado y comprobante enviado correctamente."
          : "Pedido creado correctamente. Pagarás en efectivo.", "success");
        formulario.hidden = true;
      } catch (error) {
        if (error.pedidoCreado) {
          utils.establecerMensaje(mensaje, `El pedido #${error.pedidoCreado.idPedido} ya existe. No se creó otro pedido. Selecciona el comprobante y vuelve a intentarlo.`, "error");
          mostrarResumen();
        } else {
          utils.establecerMensaje(mensaje, error.message || "No fue posible completar la operación.", "error");
        }
      } finally {
        boton.disabled = flujo.estaProcesando() || (!flujo.pendiente() && carrito.obtener().length === 0);
        botonCrear.disabled = flujo.estaProcesando();
      }
    }

    formulario.addEventListener("submit", evento => {
      evento.preventDefault();
      if (flujo.pendiente()) {
        crearPedidoConfirmado(null);
        return;
      }
      try {
        const metodo = metodoSeleccionado();
        if (!metodo) throw new Error("Selecciona un método de pago válido.");
        if (metodo === "NEQUI") {
          if (!comprobante.files[0]) throw new Error("Adjunta el comprobante de pago Nequi.");
          utils.validarImagenReferencia(comprobante.files[0]);
        }
        mostrarConfirmacion({ ...leerDatosEntrega(), metodo });
        utils.establecerMensaje(mensaje, "Revisa el resumen y confirma para crear el pedido.", "info");
      } catch (error) {
        utils.establecerMensaje(mensaje, error.message || "Revisa los datos del pedido.", "error");
      }
    });

    formulario.addEventListener("input", evento => {
      if (!evento.target.closest("#confirmacionPedido")) ocultarConfirmacion();
    });
    botonEditar.addEventListener("click", () => {
      ocultarConfirmacion();
      document.getElementById("nombreReceptor").focus();
    });
    botonCrear.addEventListener("click", () => {
      if (confirmacionActual) crearPedidoConfirmado(confirmacionActual);
    });

    mostrarResumen();
    if (!flujo.pendiente()) precargarEntrega();
  }

  window.PastelarteCheckout = Object.freeze({
    clavePendiente: CLAVE_NEQUI_PENDIENTE,
    detalleCheckout,
    datosEntrega,
    construirSolicitud,
    crearFlujo
  });
  document.addEventListener("DOMContentLoaded", iniciarPagina);
})();
