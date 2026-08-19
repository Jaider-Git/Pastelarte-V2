(function () {
  "use strict";

  const TRANSICIONES = Object.freeze({
    PENDIENTE: ["CONFIRMADO", "CANCELADO"],
    CONFIRMADO: ["EN_PREPARACION", "CANCELADO"],
    EN_PREPARACION: ["LISTO", "CANCELADO"],
    LISTO: ["ENTREGADO"],
    ENTREGADO: [],
    CANCELADO: []
  });
  const ETIQUETAS = Object.freeze({
    PENDIENTE: "Pendiente", CONFIRMADO: "Confirmado", EN_PREPARACION: "En preparación",
    LISTO: "Listo", ENTREGADO: "Entregado", CANCELADO: "Cancelado",
    PAGADO: "Pagado", RECHAZADO: "Rechazado", ACTIVO: "Activo", INACTIVO: "Inactivo"
  });

  function puedeAcceder(usuario) {
    return usuario?.rol === "ADMIN";
  }

  function transicionesDesde(estado) {
    return [...(TRANSICIONES[estado] || [])];
  }

  function datosProducto(datos) {
    return {
      nombre: String(datos.nombre || "").trim(),
      descripcion: String(datos.descripcion || "").trim() || null,
      categoria: String(datos.categoria || "").trim(),
      precioBase: Number(datos.precioBase),
      imagen: String(datos.imagen || "").trim() || null
    };
  }

  function datosPorcion(datos) {
    return {
      porciones: Math.trunc(Number(datos.porciones)),
      precioAdicional: Number(datos.precioAdicional),
      estado: datos.estado || "ACTIVO"
    };
  }

  function filtrarProductosPorCategoria(productos, categoria) {
    const codigo = String(categoria || "").trim().toLowerCase();
    if (!codigo) return [...(productos || [])];
    return (productos || []).filter(producto => String(producto.categoria || "").toLowerCase() === codigo);
  }

  function normalizarBusqueda(valor) {
    return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  function filtrarClientes(clientes, termino) {
    const consulta = normalizarBusqueda(termino);
    if (!consulta) return [...(clientes || [])];
    return (clientes || []).filter(cliente =>
      normalizarBusqueda(cliente.nombre).includes(consulta)
      || normalizarBusqueda(cliente.correo).includes(consulta));
  }

  function fechaEnRango(valor, desde, hasta) {
    const fecha = String(valor || "").slice(0, 10);
    if (!fecha) return !desde && !hasta;
    return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
  }

  function filtrarPedidos(pedidos, filtros = {}) {
    const consulta = normalizarBusqueda(filtros.busqueda);
    return (pedidos || []).filter(pedido => {
      const coincideTexto = !consulta || [pedido.idPedido, pedido.nombreUsuario, pedido.correoUsuario]
        .some(valor => normalizarBusqueda(valor).includes(consulta));
      return coincideTexto
        && fechaEnRango(pedido.fecha, filtros.desde, filtros.hasta)
        && (!filtros.estadoPedido || pedido.estado === filtros.estadoPedido)
        && (!filtros.estadoPago || pedido.pago?.estado === filtros.estadoPago);
    });
  }

  function filtrarMensajes(mensajes, filtros = {}) {
    const consulta = normalizarBusqueda(filtros.busqueda);
    return (mensajes || []).filter(item => {
      const coincideTexto = !consulta || [item.nombre, item.correo, item.asunto, item.mensaje]
        .some(valor => normalizarBusqueda(valor).includes(consulta));
      return coincideTexto && fechaEnRango(item.fecha, filtros.desde, filtros.hasta);
    });
  }

  function iniciarPagina() {
    const api = window.PastelarteApi;
    const utils = window.PastelarteUtils;
    const panel = document.getElementById("panelAdmin");
    if (!panel) return;
    const denegado = document.getElementById("accesoDenegado");
    const listaProductos = document.getElementById("listaProductos");
    const listaPedidos = document.getElementById("listaPedidosAdmin");
    const resumenAnalitica = document.getElementById("resumenAnalitica");
    const estadoAnalitica = document.getElementById("estadoAnalitica");
    const listaMensajes = document.getElementById("listaMensajesAdmin");
    const estadoMensajes = document.getElementById("estadoMensajes");
    const listaClientes = document.getElementById("listaClientesAdmin");
    const estadoClientes = document.getElementById("estadoClientes");
    const resumenClientes = document.getElementById("resumenClientes");
    const buscarClientes = document.getElementById("buscarClientes");
    const buscarPedidos = document.getElementById("buscarPedidos");
    const pedidosDesde = document.getElementById("pedidosDesde");
    const pedidosHasta = document.getElementById("pedidosHasta");
    const filtroEstadoPedido = document.getElementById("filtroEstadoPedido");
    const filtroEstadoPago = document.getElementById("filtroEstadoPago");
    const resumenPedidos = document.getElementById("resumenPedidos");
    const buscarMensajes = document.getElementById("buscarMensajes");
    const mensajesDesde = document.getElementById("mensajesDesde");
    const mensajesHasta = document.getElementById("mensajesHasta");
    const resumenMensajes = document.getElementById("resumenMensajes");
    const filtroCategoria = document.getElementById("filtroCategoriaProductos");
    const estadoProductos = document.getElementById("estadoProductos");
    const estadoPedidos = document.getElementById("estadoPedidosAdmin");
    const formProducto = document.getElementById("formProducto");
    let productos = [];
    let pedidos = [];
    let clientes = [];
    let mensajes = [];
    let idProductoEditando = null;
    let urlComprobante = null;

    function mensaje(elemento, texto, tipo = "info") {
      if (!elemento) return;
      elemento.textContent = texto || "";
      elemento.className = `mensaje-admin mensaje-admin--${tipo}`;
      elemento.hidden = !texto;
    }

    function boton(texto, clase, accion) {
      const control = utils.crearElementoSeguro("button", texto, clase || "");
      control.type = "button";
      if (accion) control.addEventListener("click", accion);
      return control;
    }

    function estado(estadoActual) {
      return utils.crearElementoSeguro("span", ETIQUETAS[estadoActual] || estadoActual, `estado-admin estado-admin--${String(estadoActual).toLowerCase()}`);
    }

    function cambiarVista(nombre) {
      document.querySelectorAll(".admin-vista").forEach(vista => { vista.hidden = vista.id !== `vista${nombre[0].toUpperCase()}${nombre.slice(1)}`; });
      document.querySelectorAll(".admin-tab").forEach(tab => tab.classList.toggle("activo", tab.dataset.vista === nombre));
      if (nombre === "productos") cargarProductos();
      if (nombre === "pedidos") cargarPedidos();
      if (nombre === "analitica") cargarAnalitica();
      if (nombre === "clientes") cargarClientes();
      if (nombre === "mensajes") cargarMensajes();
    }

    function crearMetrica(etiqueta, valor, detalle = "") {
      const tarjeta = document.createElement("article");
      tarjeta.className = "metrica-admin";
      tarjeta.append(utils.crearElementoSeguro("small", etiqueta), utils.crearElementoSeguro("strong", valor));
      if (detalle) tarjeta.appendChild(utils.crearElementoSeguro("span", detalle));
      return tarjeta;
    }

    async function cargarAnalitica() {
      mensaje(estadoAnalitica, "Calculando métricas…");
      try {
        const datos = await api.admin.analitica.obtener();
        resumenAnalitica.replaceChildren(
          crearMetrica("Ingresos acumulados", utils.formatearMoneda(datos.ingresosTotales), "Pagos PAGADO, sin pedidos cancelados"),
          crearMetrica("Ingresos del mes", utils.formatearMoneda(datos.ingresosMesActual), "Según fecha del pedido"),
          crearMetrica("Producto más vendido del mes", datos.productoMasVendidoMes || "Sin ventas", datos.productoMasVendidoMes ? `${datos.cantidadProductoMasVendidoMes} unidades en ${datos.pedidosConProductoMasVendidoMes} pedido(s)` : ""),
          crearMetrica("Pedidos del mes", String(datos.totalPedidosMes ?? 0), "Sin pedidos cancelados"),
          crearMetrica("Pagos pendientes", String(datos.pagosPendientes ?? 0), "Acumulados, sin pedidos cancelados"),
          crearMetrica("Pedidos entregados del mes", String(datos.pedidosEntregadosMes ?? 0))
        );
        mensaje(estadoAnalitica, "");
      } catch (error) {
        resumenAnalitica.replaceChildren();
        mensaje(estadoAnalitica, error.message || "No fue posible cargar la analítica.", "error");
      }
    }

    function abrirProducto(producto = null) {
      idProductoEditando = producto?.idProducto || null;
      document.getElementById("tituloFormProducto").textContent = producto ? `Editar producto #${producto.idProducto}` : "Nuevo producto";
      document.getElementById("productoNombre").value = producto?.nombre || "";
      document.getElementById("productoDescripcion").value = producto?.descripcion || "";
      document.getElementById("productoCategoria").value = producto?.categoria || "pastel";
      document.getElementById("productoPrecioBase").value = producto?.precioBase ?? "";
      document.getElementById("productoImagen").value = producto?.imagen || "";
      document.getElementById("productoImagenArchivo").value = "";
      formProducto.hidden = false;
      formProducto.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    async function guardarProducto(evento) {
      evento.preventDefault();
      const control = document.getElementById("guardarProducto");
      const datos = datosProducto({
        nombre: document.getElementById("productoNombre").value,
        descripcion: document.getElementById("productoDescripcion").value,
        categoria: document.getElementById("productoCategoria").value,
        precioBase: document.getElementById("productoPrecioBase").value,
        imagen: document.getElementById("productoImagen").value
      });
      control.disabled = true;
      mensaje(estadoProductos, "Guardando producto…");
      try {
        const archivoImagen = document.getElementById("productoImagenArchivo").files[0];
        if (archivoImagen) {
          utils.validarImagenReferencia(archivoImagen);
          const subida = await api.admin.productos.subirImagen(archivoImagen);
          datos.imagen = subida.ruta;
        }
        if (idProductoEditando) await api.admin.productos.actualizar(idProductoEditando, datos);
        else await api.admin.productos.crear(datos);
        formProducto.hidden = true;
        mensaje(estadoProductos, "Producto guardado correctamente.", "success");
        await cargarProductos(false);
      } catch (error) {
        mensaje(estadoProductos, error.message || "No fue posible guardar el producto.", "error");
      } finally { control.disabled = false; }
    }

    function crearFormularioPorcion(producto) {
      const form = document.createElement("form");
      form.className = "form-porcion";
      form.dataset.idPorcion = "";
      const campoPorciones = document.createElement("label");
      campoPorciones.textContent = "Número de porciones";
      const porciones = document.createElement("input");
      porciones.type = "number"; porciones.min = "1"; porciones.required = true;
      campoPorciones.appendChild(porciones);
      const campoPrecio = document.createElement("label");
      campoPrecio.textContent = "Precio adicional";
      const precio = document.createElement("input");
      precio.type = "number"; precio.min = "0"; precio.step = "100"; precio.required = true;
      campoPrecio.appendChild(precio);
      const campoEstado = document.createElement("label");
      campoEstado.textContent = "Estado";
      const selectorEstado = document.createElement("select");
      ["ACTIVO", "INACTIVO"].forEach(valor => { const opcion = document.createElement("option"); opcion.value = valor; opcion.textContent = ETIQUETAS[valor]; selectorEstado.appendChild(opcion); });
      campoEstado.appendChild(selectorEstado);
      const guardar = utils.crearElementoSeguro("button", "Agregar porción", "btn-admin");
      guardar.type = "submit";
      form.append(campoPorciones, campoPrecio, campoEstado, guardar);
      form.addEventListener("submit", async evento => {
        evento.preventDefault();
        guardar.disabled = true;
        const datos = datosPorcion({ porciones: porciones.value, precioAdicional: precio.value, estado: selectorEstado.value });
        try {
          if (form.dataset.idPorcion) await api.admin.productos.actualizarPorcion(producto.idProducto, form.dataset.idPorcion, datos);
          else await api.admin.productos.crearPorcion(producto.idProducto, datos);
          mensaje(estadoProductos, "Porción guardada correctamente.", "success");
          await cargarProductos(false);
        } catch (error) {
          mensaje(estadoProductos, error.message || "No fue posible guardar la porción.", "error");
          guardar.disabled = false;
        }
      });
      form.editar = porcion => {
        form.dataset.idPorcion = porcion.idProductoPorcion;
        porciones.value = porcion.porciones;
        precio.value = porcion.precioAdicional;
        selectorEstado.value = porcion.estado;
        guardar.textContent = "Guardar porción";
      };
      return form;
    }

    function crearPorciones(producto) {
      const seccion = document.createElement("div");
      seccion.className = "porciones-admin";
      seccion.appendChild(utils.crearElementoSeguro("h4", "Porciones normalizadas"));
      const form = crearFormularioPorcion(producto);
      if (!producto.porciones?.length) seccion.appendChild(utils.crearElementoSeguro("p", "Este producto aún no tiene porciones.", "estado-vacio"));
      (producto.porciones || []).forEach(porcion => {
        const fila = document.createElement("div");
        fila.className = "porcion-fila";
        fila.append(
          utils.crearElementoSeguro("span", `${porcion.porciones} porciones`),
          utils.crearElementoSeguro("span", `+${utils.formatearMoneda(porcion.precioAdicional)} · ${ETIQUETAS[porcion.estado]}`)
        );
        const acciones = document.createElement("div"); acciones.className = "acciones-admin";
        acciones.append(
          boton("Editar", "", () => form.editar(porcion)),
          boton(porcion.estado === "ACTIVO" ? "Desactivar" : "Activar", "", async () => {
            await ejecutarProducto(() => api.admin.productos.cambiarEstadoPorcion(producto.idProducto, porcion.idProductoPorcion, porcion.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO"), "Estado de porción actualizado.");
          }),
          boton("Eliminar", "peligro", async () => {
            if (!window.confirm("¿Eliminar esta porción?")) return;
            await ejecutarProducto(() => api.admin.productos.eliminarPorcion(producto.idProducto, porcion.idProductoPorcion), "Porción eliminada.");
          })
        );
        fila.appendChild(acciones); seccion.appendChild(fila);
      });
      seccion.appendChild(form);
      return seccion;
    }

    async function ejecutarProducto(operacion, exito) {
      mensaje(estadoProductos, "Procesando…");
      try { await operacion(); mensaje(estadoProductos, exito, "success"); await cargarProductos(false); }
      catch (error) { mensaje(estadoProductos, error.message || "No fue posible completar la operación.", "error"); }
    }

    function crearProducto(producto) {
      const articulo = document.createElement("article"); articulo.className = "producto-admin";
      const resumen = document.createElement("div"); resumen.className = "producto-resumen";
      const imagen = document.createElement("img"); imagen.src = utils.resolverImagen(producto.imagen); imagen.alt = `Imagen de ${producto.nombre}`;
      imagen.addEventListener("error", () => { imagen.src = utils.resolverImagen(null); }, { once: true });
      const texto = document.createElement("div");
      texto.append(utils.crearElementoSeguro("h3", producto.nombre), utils.crearElementoSeguro("p", `${producto.categoria} · ${utils.formatearMoneda(producto.precioBase)}`), estado(producto.estado));
      const acciones = document.createElement("div"); acciones.className = "acciones-admin";
      acciones.append(
        boton("Editar", "", () => abrirProducto(producto)),
        boton(producto.estado === "ACTIVO" ? "Desactivar" : "Activar", "", () => ejecutarProducto(() => api.admin.productos.cambiarEstado(producto.idProducto, producto.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO"), "Estado del producto actualizado.")),
        boton("Eliminar", "peligro", async () => {
          if (!window.confirm("El producto solo se eliminará si no tiene referencias históricas. ¿Continuar?")) return;
          await ejecutarProducto(() => api.admin.productos.eliminar(producto.idProducto), "Producto eliminado.");
        })
      );
      resumen.append(imagen, texto, acciones); articulo.append(resumen, crearPorciones(producto)); return articulo;
    }

    function renderizarProductos() {
      const visibles = filtrarProductosPorCategoria(productos, filtroCategoria.value);
      listaProductos.replaceChildren();
      if (!visibles.length) {
        listaProductos.appendChild(utils.crearElementoSeguro("p", filtroCategoria.value ? "No hay productos en esta categoría." : "No hay productos registrados.", "estado-vacio"));
        return;
      }
      visibles.forEach(producto => listaProductos.appendChild(crearProducto(producto)));
    }

    async function cargarProductos(mostrarCarga = true) {
      if (mostrarCarga) mensaje(estadoProductos, "Cargando productos…");
      try {
        const respuesta = await api.admin.productos.listar();
        productos = Array.isArray(respuesta) ? respuesta : [];
        renderizarProductos();
        if (mostrarCarga) mensaje(estadoProductos, "");
      } catch (error) { mensaje(estadoProductos, error.message || "No fue posible cargar productos.", "error"); }
    }

    function crearPersonalizacion(detalle, idPedido) {
      const bloque = document.createElement("div"); bloque.className = "personalizacion-admin";
      bloque.appendChild(utils.crearElementoSeguro("strong", "Personalización"));
      [["Tamaño",detalle.tamano],["Sabor",detalle.sabor],["Decoración",detalle.tipoDecoracion],["Mensaje",detalle.mensaje],["Descripción",detalle.descripcion],["Costo extra",detalle.costoExtra == null ? null : utils.formatearMoneda(detalle.costoExtra)]].filter(([,v]) => v != null && v !== "").forEach(([n,v]) => bloque.appendChild(utils.crearElementoSeguro("p", `${n}: ${v}`)));
      if (detalle.imagen) bloque.appendChild(boton("Ver imagen de referencia", "", evento => verImagenPersonalizacion(idPedido, detalle.idDetalle, evento.currentTarget)));
      return bloque;
    }

    function crearPedido(pedido) {
      const articulo = document.createElement("article"); articulo.className = "pedido-admin";
      const cabecera = document.createElement("div"); cabecera.className = "pedido-cabecera";
      const titulo = document.createElement("div"); titulo.append(utils.crearElementoSeguro("h3", `Pedido #${pedido.idPedido}`), utils.crearElementoSeguro("p", pedido.nombreUsuario || `Usuario #${pedido.idUsuario}`));
      if (pedido.correoUsuario) titulo.appendChild(utils.crearElementoSeguro("p", pedido.correoUsuario));
      cabecera.append(titulo, estado(pedido.estado)); articulo.appendChild(cabecera);
      const meta = document.createElement("div"); meta.className = "pedido-meta";
      [["Fecha",new Date(pedido.fecha).toLocaleString("es-CO")],["Total",utils.formatearMoneda(pedido.total)],["Método",pedido.pago?.metodoPagoCodigo || "—"],["Pago",ETIQUETAS[pedido.pago?.estado] || pedido.pago?.estado || "—"]].forEach(([n,v]) => { const item=document.createElement("div"); item.append(utils.crearElementoSeguro("small",n),utils.crearElementoSeguro("strong",v)); meta.appendChild(item); });
      articulo.appendChild(meta);
      const entrega = document.createElement("div"); entrega.className = "entrega-admin";
      entrega.appendChild(utils.crearElementoSeguro("strong", "Datos históricos de entrega"));
      const entregaDatos = document.createElement("dl");
      [["Receptor",pedido.nombreReceptor],["Teléfono",pedido.telefonoEntrega],["Dirección",pedido.direccionEntrega],["Ciudad",pedido.ciudadEntrega],["Barrio o sector",pedido.barrioEntrega],["Observaciones",pedido.observacionesEntrega]].filter(([,v])=>v).forEach(([n,v])=>entregaDatos.append(utils.crearElementoSeguro("dt",n),utils.crearElementoSeguro("dd",v)));
      entrega.appendChild(entregaDatos); articulo.appendChild(entrega);
      const detalles = document.createElement("div"); detalles.className = "detalles-admin";
      (pedido.detalles || []).forEach(detalle => { const item=document.createElement("div"); item.className="detalle-admin"; item.appendChild(utils.crearElementoSeguro("strong",`${detalle.cantidad} × ${detalle.nombreProducto}`)); const dl=document.createElement("dl"); [["Porción",detalle.idProductoPorcion ? `#${detalle.idProductoPorcion}`:"—"],["Unitario histórico",utils.formatearMoneda(detalle.precioUnitario)],["Subtotal",utils.formatearMoneda(detalle.subtotal)]].forEach(([n,v]) => dl.append(utils.crearElementoSeguro("dt",n),utils.crearElementoSeguro("dd",v))); item.appendChild(dl); if ([detalle.tamano,detalle.sabor,detalle.tipoDecoracion,detalle.mensaje,detalle.descripcion,detalle.imagen,detalle.costoExtra].some(v=>v!=null&&v!=="")) item.appendChild(crearPersonalizacion(detalle, pedido.idPedido)); detalles.appendChild(item); });
      articulo.appendChild(detalles);
      const destinos = transicionesDesde(pedido.estado);
      if (destinos.length) { const gestion=document.createElement("form"); gestion.className="gestion-pedido"; const label=document.createElement("label"); label.textContent="Nuevo estado"; const select=document.createElement("select"); select.className="select-estado"; destinos.forEach(valor=>{const opcion=document.createElement("option");opcion.value=valor;opcion.textContent=ETIQUETAS[valor];select.appendChild(opcion);}); label.appendChild(select); const guardar=utils.crearElementoSeguro("button","Actualizar estado","btn-admin"); guardar.type="submit"; gestion.append(label,guardar); gestion.addEventListener("submit",async evento=>{evento.preventDefault();guardar.disabled=true;await ejecutarPedido(()=>api.admin.pedidos.cambiarEstado(pedido.idPedido,select.value),"Estado del pedido actualizado.");}); articulo.appendChild(gestion); }
      if (pedido.pago?.idPago) { const pagos=document.createElement("div"); pagos.className="gestion-pago acciones-admin"; if (pedido.pago.comprobante) pagos.appendChild(boton("Ver comprobante privado","",evento=>verComprobante(pedido.pago.idPago,evento.currentTarget))); if (pedido.pago.estado === "PENDIENTE") pagos.append(boton("Aprobar pago","",()=>ejecutarPedido(()=>api.admin.pagos.aprobar(pedido.pago.idPago),"Pago aprobado.")),boton("Rechazar pago","peligro",async()=>{if(window.confirm("¿Rechazar este pago? El pedido permanecerá PENDIENTE.")) await ejecutarPedido(()=>api.admin.pagos.rechazar(pedido.pago.idPago),"Pago rechazado.");})); articulo.appendChild(pagos); }
      return articulo;
    }

    async function ejecutarPedido(operacion, exito) { mensaje(estadoPedidos,"Procesando…"); try{await operacion();mensaje(estadoPedidos,exito,"success");await cargarPedidos(false);}catch(error){mensaje(estadoPedidos,error.message||"No fue posible completar la operación.","error");} }
    function filtrosPedidosActuales() { return { busqueda:buscarPedidos.value, desde:pedidosDesde.value, hasta:pedidosHasta.value, estadoPedido:filtroEstadoPedido.value, estadoPago:filtroEstadoPago.value }; }
    function renderizarPedidos() { const visibles=filtrarPedidos(pedidos,filtrosPedidosActuales());listaPedidos.replaceChildren();resumenPedidos.textContent=pedidos.length?`Mostrando ${visibles.length} de ${pedidos.length} pedido(s).`:"0 pedidos registrados.";if(!visibles.length){listaPedidos.appendChild(utils.crearElementoSeguro("p",pedidos.length?"No hay pedidos que coincidan con los filtros.":"No hay pedidos registrados.","estado-vacio"));return;}visibles.slice().sort((a,b)=>new Date(b.fecha)-new Date(a.fecha)).forEach(pedido=>listaPedidos.appendChild(crearPedido(pedido)));}
    async function cargarPedidos(mostrarCarga=true) { if(mostrarCarga) mensaje(estadoPedidos,"Cargando pedidos…"); try{const respuesta=await api.admin.pedidos.listar();pedidos=Array.isArray(respuesta)?respuesta:[];renderizarPedidos();if(mostrarCarga)mensaje(estadoPedidos,"");}catch(error){pedidos=[];listaPedidos.replaceChildren();resumenPedidos.textContent="";mensaje(estadoPedidos,error.message||"No fue posible cargar pedidos.","error");} }

    function crearMensajeContacto(item) {
      const articulo = document.createElement("article");
      articulo.className = `mensaje-contacto-admin${item.leido ? " leido" : ""}`;
      const cabecera = document.createElement("div"); cabecera.className = "mensaje-contacto-cabecera";
      const identidad = document.createElement("div");
      identidad.append(
        utils.crearElementoSeguro("strong", item.nombre),
        utils.crearElementoSeguro("div", `${item.correo}${item.telefono ? ` · ${item.telefono}` : ""}`, "mensaje-contacto-meta"),
        utils.crearElementoSeguro("div", new Date(item.fecha).toLocaleString("es-CO"), "mensaje-contacto-meta")
      );
      const acciones = document.createElement("div"); acciones.className = "acciones-admin";
      acciones.appendChild(boton(item.leido ? "Marcar no leído" : "Marcar leído", "", async () => {
        try {
          await api.admin.mensajes.cambiarLeido(item.idMensaje, !item.leido);
          await cargarMensajes(false);
        } catch (error) { mensaje(estadoMensajes, error.message || "No fue posible actualizar el mensaje.", "error"); }
      }));
      cabecera.append(identidad, acciones);
      articulo.append(cabecera, utils.crearElementoSeguro("p", item.mensaje));
      return articulo;
    }

    async function cargarMensajes(mostrarCarga = true) {
      if (mostrarCarga) mensaje(estadoMensajes, "Cargando mensajes…");
      try {
        const respuesta = await api.admin.mensajes.listar();
        mensajes = Array.isArray(respuesta) ? respuesta : [];
        renderizarMensajes();
        if (mostrarCarga) mensaje(estadoMensajes, "");
      } catch (error) { mensajes=[];listaMensajes.replaceChildren();resumenMensajes.textContent="";mensaje(estadoMensajes, error.message || "No fue posible cargar los mensajes.", "error"); }
    }

    function filtrosMensajesActuales() { return { busqueda:buscarMensajes.value, desde:mensajesDesde.value, hasta:mensajesHasta.value }; }
    function renderizarMensajes() { const visibles=filtrarMensajes(mensajes,filtrosMensajesActuales());listaMensajes.replaceChildren();resumenMensajes.textContent=mensajes.length?`Mostrando ${visibles.length} de ${mensajes.length} mensaje(s).`:"0 mensajes recibidos.";if(!visibles.length){listaMensajes.appendChild(utils.crearElementoSeguro("p",mensajes.length?"No hay mensajes que coincidan con los filtros.":"No hay mensajes recibidos.","estado-vacio"));return;}visibles.slice().sort((a,b)=>new Date(b.fecha)-new Date(a.fecha)).forEach(item=>listaMensajes.appendChild(crearMensajeContacto(item)));}

    function crearCliente(item) {
      const articulo = document.createElement("article");
      articulo.className = "cliente-admin";
      const identidad = document.createElement("div");
      identidad.className = "cliente-identidad";
      identidad.append(utils.crearElementoSeguro("strong", item.nombre), utils.crearElementoSeguro("span", item.correo));
      const dato = (etiqueta, valor) => {
        const bloque = document.createElement("div");
        bloque.append(utils.crearElementoSeguro("small", etiqueta), utils.crearElementoSeguro("span", valor || "—"));
        return bloque;
      };
      articulo.append(
        identidad,
        dato("Teléfono", item.telefono),
        dato("Dirección", item.direccion),
        dato("Pedidos", String(item.cantidadPedidos ?? 0)),
        dato("Total gastado", utils.formatearMoneda(item.totalHistoricoGastado))
      );
      return articulo;
    }

    function renderizarClientes() {
      const visibles = filtrarClientes(clientes, buscarClientes.value);
      listaClientes.replaceChildren();
      resumenClientes.textContent = clientes.length
        ? `Mostrando ${visibles.length} de ${clientes.length} cliente(s) registrado(s).`
        : "0 clientes registrados.";
      if (!visibles.length) {
        listaClientes.appendChild(utils.crearElementoSeguro("p", clientes.length ? "No hay clientes que coincidan con la búsqueda." : "No hay clientes registrados.", "estado-vacio"));
        return;
      }
      visibles.forEach(item => listaClientes.appendChild(crearCliente(item)));
    }

    async function cargarClientes(mostrarCarga = true) {
      if (mostrarCarga) mensaje(estadoClientes, "Cargando clientes…");
      try {
        const respuesta = await api.admin.clientes.listar();
        clientes = Array.isArray(respuesta) ? respuesta : [];
        renderizarClientes();
        if (mostrarCarga) mensaje(estadoClientes, "");
      } catch (error) {
        clientes = [];
        listaClientes.replaceChildren();
        resumenClientes.textContent = "";
        mensaje(estadoClientes, error.message || "No fue posible cargar los clientes.", "error");
      }
    }

    async function abrirArchivoPrivado(cargar, titulo, mensajeError, activador) { mensaje(estadoPedidos,`Cargando ${titulo.toLowerCase()}…`); try{const archivo=await cargar();if(urlComprobante)URL.revokeObjectURL(urlComprobante);urlComprobante=URL.createObjectURL(archivo);document.getElementById("tituloVisorPrivado").textContent=titulo;const imagen=document.getElementById("imagenComprobante");imagen.src=urlComprobante;imagen.alt=titulo;window.PastelarteModal.abrir(document.getElementById("visorComprobante"),activador);mensaje(estadoPedidos,"");}catch(error){mensaje(estadoPedidos,error.message||mensajeError,"error");} }
    function verComprobante(idPago, activador) { return abrirArchivoPrivado(() => api.admin.pagos.comprobante(idPago), "Comprobante privado", "No fue posible abrir el comprobante.", activador); }
    function verImagenPersonalizacion(idPedido, idDetalle, activador) { return abrirArchivoPrivado(() => api.admin.pedidos.imagenPersonalizacion(idPedido, idDetalle), "Imagen de referencia privada", "No fue posible abrir la imagen de referencia.", activador); }

    async function validarAcceso() {
      try {
        const usuario = await api.usuarios.actual();
        api.actualizarUsuario(usuario);
        if (!puedeAcceder(usuario)) { panel.hidden=true; denegado.hidden=false; return; }
        denegado.hidden=true; panel.hidden=false; cambiarVista("analitica");
      } catch (error) { panel.hidden=true; denegado.hidden=false; denegado.querySelector("p").textContent=error.estado===401?"Tu sesión no es válida o ha expirado.":"No fue posible verificar los permisos."; }
    }

    document.querySelectorAll(".admin-tab").forEach(tab=>tab.addEventListener("click",()=>cambiarVista(tab.dataset.vista)));
    document.getElementById("btnNuevoProducto").addEventListener("click",()=>abrirProducto());
    document.getElementById("cancelarProducto").addEventListener("click",()=>{formProducto.hidden=true;});
    document.getElementById("refrescarPedidos").addEventListener("click",()=>cargarPedidos());
    document.getElementById("refrescarAnalitica").addEventListener("click",()=>cargarAnalitica());
    document.getElementById("refrescarMensajes").addEventListener("click",()=>cargarMensajes());
    document.getElementById("refrescarClientes").addEventListener("click",()=>cargarClientes());
    buscarClientes.addEventListener("input", renderizarClientes);
    [buscarPedidos,pedidosDesde,pedidosHasta,filtroEstadoPedido,filtroEstadoPago].forEach(control=>control.addEventListener(control.tagName==="INPUT"?"input":"change",renderizarPedidos));
    [buscarMensajes,mensajesDesde,mensajesHasta].forEach(control=>control.addEventListener("input",renderizarMensajes));
    document.getElementById("limpiarFiltrosPedidos").addEventListener("click",()=>{[buscarPedidos,pedidosDesde,pedidosHasta,filtroEstadoPedido,filtroEstadoPago].forEach(control=>{control.value="";});renderizarPedidos();});
    document.getElementById("limpiarFiltrosMensajes").addEventListener("click",()=>{[buscarMensajes,mensajesDesde,mensajesHasta].forEach(control=>{control.value="";});renderizarMensajes();});
    document.getElementById("limpiarBusquedaClientes").addEventListener("click",()=>{buscarClientes.value="";renderizarClientes();buscarClientes.focus();});
    filtroCategoria.addEventListener("change", renderizarProductos);
    formProducto.addEventListener("submit",guardarProducto);
    document.getElementById("visorComprobante").addEventListener("close",()=>{if(urlComprobante){URL.revokeObjectURL(urlComprobante);urlComprobante=null;}document.getElementById("imagenComprobante").removeAttribute("src");});
    validarAcceso();
  }

  window.PastelarteAdmin = Object.freeze({ puedeAcceder, transicionesDesde, datosProducto, datosPorcion, filtrarProductosPorCategoria, filtrarClientes, filtrarPedidos, filtrarMensajes, fechaEnRango, estados: ETIQUETAS });
  document.addEventListener("DOMContentLoaded", iniciarPagina);
})();
