(function () {
  "use strict";

  const api = window.PastelarteApi;
  const utils = window.PastelarteUtils;
  const carrito = window.PastelarteCarrito;
  const DECORACIONES = Object.freeze({
    NINGUNA: { etiqueta: "Ninguna", costo: 0 },
    BASICA: { etiqueta: "Básica", costo: 5000 },
    ESPECIAL: { etiqueta: "Especial", costo: 10000 },
    PREMIUM: { etiqueta: "Premium", costo: 15000 },
    DISENO_COMPLETO: { etiqueta: "Diseño completo", costo: 20000 }
  });

  let productos = [];
  let rutaImagen = null;
  let urlPrevisualizacion = null;

  const elemento = id => document.getElementById(id);

  function productoSeleccionado() {
    return productos.find(producto => String(producto.idProducto) === elemento("producto").value);
  }

  function porcionesActivas(producto) {
    return Array.isArray(producto?.porciones)
      ? producto.porciones.filter(porcion => porcion.estado === "ACTIVO")
      : [];
  }

  function porcionSeleccionada() {
    return porcionesActivas(productoSeleccionado())
      .find(porcion => String(porcion.idProductoPorcion) === elemento("porcion").value);
  }

  function costoDecoracion() {
    return DECORACIONES[elemento("tipoDecoracion").value]?.costo || 0;
  }

  function actualizarEstimacion() {
    const producto = productoSeleccionado();
    const porcion = porcionSeleccionada();
    const cantidad = Math.max(1, Number(elemento("cantidad").value) || 1);
    const unitario = Number(producto?.precioBase || 0) + Number(porcion?.precioAdicional || 0) + costoDecoracion();
    elemento("precioEstimado").textContent = utils.formatearMoneda(unitario * cantidad);
  }

  function cargarPorciones() {
    const selector = elemento("porcion");
    selector.replaceChildren();
    porcionesActivas(productoSeleccionado())
      .slice()
      .sort((a, b) => Number(a.porciones) - Number(b.porciones))
      .forEach(porcion => {
        const opcion = document.createElement("option");
        opcion.value = String(porcion.idProductoPorcion);
        opcion.textContent = `${porcion.porciones} porciones · +${utils.formatearMoneda(porcion.precioAdicional)}`;
        selector.appendChild(opcion);
      });
    selector.disabled = selector.options.length === 0;
    elemento("btnAgregarPersonalizado").disabled = selector.options.length === 0;
    actualizarEstimacion();
  }

  async function cargarProductos() {
    const selector = elemento("producto");
    const estado = elemento("estadoPersonalizacion");
    utils.establecerMensaje(estado, "Cargando productos…", "info");
    try {
      const respuesta = await api.productos.listar();
      productos = Array.isArray(respuesta)
        ? respuesta.filter(producto => producto.estado === "ACTIVO" && porcionesActivas(producto).length)
        : [];
      selector.replaceChildren();
      productos.forEach(producto => {
        const opcion = document.createElement("option");
        opcion.value = String(producto.idProducto);
        opcion.textContent = producto.nombre;
        selector.appendChild(opcion);
      });
      const solicitado = new URLSearchParams(window.location.search).get("producto");
      if (solicitado && productos.some(producto => String(producto.idProducto) === solicitado)) selector.value = solicitado;
      selector.disabled = productos.length === 0;
      cargarPorciones();
      utils.establecerMensaje(estado, productos.length ? "" : "No hay productos con porciones disponibles.", productos.length ? "info" : "error");
    } catch (error) {
      utils.establecerMensaje(estado, error.message || "No fue posible cargar los productos.", "error");
      elemento("btnAgregarPersonalizado").disabled = true;
    }
  }

  function validarArchivo(archivo) {
    return utils.validarImagenReferencia(archivo);
  }

  function previsualizar(archivo) {
    const imagen = elemento("vistaPrevia");
    if (urlPrevisualizacion) URL.revokeObjectURL(urlPrevisualizacion);
    urlPrevisualizacion = archivo ? URL.createObjectURL(archivo) : null;
    imagen.hidden = !urlPrevisualizacion;
    if (urlPrevisualizacion) imagen.src = urlPrevisualizacion;
  }

  async function subirReferencia(archivo) {
    if (!archivo) return null;
    validarArchivo(archivo);
    if (!api.obtenerToken()) {
      const retorno = `${window.location.pathname.split("/").pop()}${window.location.search}`;
      window.location.href = `login.html?returnTo=${encodeURIComponent(retorno)}`;
      throw new Error("Inicia sesión para subir la imagen de referencia.");
    }
    const respuesta = await api.personalizaciones.subirImagenReferencia(archivo);
    if (!respuesta?.ruta || /^data:/i.test(respuesta.ruta)) throw new Error("El servidor no devolvió una ruta de archivo válida.");
    return respuesta.ruta;
  }

  async function agregarPersonalizado(evento) {
    evento.preventDefault();
    const estado = elemento("estadoPersonalizacion");
    const boton = elemento("btnAgregarPersonalizado");
    const producto = productoSeleccionado();
    const porcion = porcionSeleccionada();
    if (!producto || !porcion) {
      utils.establecerMensaje(estado, "Selecciona un producto y una porción válidos.", "error");
      return;
    }

    boton.disabled = true;
    utils.establecerMensaje(estado, "Preparando tu personalización…", "info");
    try {
      const archivo = elemento("imagen").files[0];
      rutaImagen = archivo ? await subirReferencia(archivo) : null;
      const tipo = elemento("tipoDecoracion").value;
      carrito.agregar({
        idProducto: producto.idProducto,
        idProductoPorcion: porcion.idProductoPorcion,
        cantidad: Math.max(1, Math.min(99, Math.trunc(Number(elemento("cantidad").value) || 1))),
        nombre: producto.nombre,
        imagen: producto.imagen,
        precioBaseEstimado: producto.precioBase,
        porcion: { porciones: porcion.porciones, precioAdicional: porcion.precioAdicional },
        personalizacion: {
          tamano: `${porcion.porciones} porciones`,
          sabor: elemento("sabor").value,
          tipoDecoracion: tipo,
          mensaje: elemento("mensaje").value,
          descripcion: elemento("descripcion").value,
          imagen: rutaImagen,
          costoExtraEstimado: DECORACIONES[tipo].costo
        }
      });
      utils.establecerMensaje(estado, "Personalización agregada al carrito. El precio es estimado y será validado al confirmar el pedido.", "success");
    } catch (error) {
      utils.establecerMensaje(estado, error.message || "No fue posible agregar la personalización.", "error");
    } finally {
      boton.disabled = !porcionSeleccionada();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    Object.entries(DECORACIONES).forEach(([valor, detalle]) => {
      const opcion = document.createElement("option");
      opcion.value = valor;
      opcion.textContent = `${detalle.etiqueta} · +${utils.formatearMoneda(detalle.costo)}`;
      elemento("tipoDecoracion").appendChild(opcion);
    });
    elemento("producto").addEventListener("change", cargarPorciones);
    elemento("porcion").addEventListener("change", actualizarEstimacion);
    elemento("cantidad").addEventListener("input", actualizarEstimacion);
    elemento("tipoDecoracion").addEventListener("change", actualizarEstimacion);
    elemento("imagen").addEventListener("change", evento => {
      const estado = elemento("estadoArchivo");
      rutaImagen = null;
      try {
        validarArchivo(evento.target.files[0]);
        previsualizar(evento.target.files[0]);
        utils.establecerMensaje(estado, evento.target.files[0] ? "Archivo listo para subir al agregar al carrito." : "", "info");
      } catch (error) {
        evento.target.value = "";
        previsualizar(null);
        utils.establecerMensaje(estado, error.message, "error");
      }
    });
    elemento("formPersonalizar").addEventListener("submit", agregarPersonalizado);
    cargarProductos();
  });

  window.addEventListener("beforeunload", () => {
    if (urlPrevisualizacion) URL.revokeObjectURL(urlPrevisualizacion);
  });
})();
