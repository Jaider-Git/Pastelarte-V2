(function () {
  "use strict";

  const api = window.PastelarteApi;
  const utils = window.PastelarteUtils;
  const ETIQUETAS_CATEGORIA = Object.freeze({
    pastel: "Pasteles",
    postres: "Postres",
    ceroazucar: "Cero azúcar",
    adicionales: "Adicionales"
  });

  function etiquetaCategoria(categoria) {
    const codigo = String(categoria || "").trim();
    return ETIQUETAS_CATEGORIA[codigo] || codigo || "Sin categoría";
  }

  function crearEstado(mensaje, tipo, reintentar) {
    const estado = document.createElement("div");
    estado.className = `estado-catalogo estado-catalogo--${tipo}`;
    estado.setAttribute("role", tipo === "error" ? "alert" : "status");
    estado.appendChild(utils.crearElementoSeguro("p", mensaje));

    if (typeof reintentar === "function") {
      const boton = utils.crearElementoSeguro("button", "Intentar de nuevo", "btn-reintentar");
      boton.type = "button";
      boton.addEventListener("click", reintentar);
      estado.appendChild(boton);
    }
    return estado;
  }

  function precioFinal(producto, porcion) {
    const tienePrecioFinal = porcion.precioFinal !== null
      && porcion.precioFinal !== undefined
      && porcion.precioFinal !== "";
    const finalDto = Number(porcion.precioFinal);
    if (tienePrecioFinal && Number.isFinite(finalDto)) return finalDto;
    return Number(producto.precioBase || 0) + Number(porcion.precioAdicional || 0);
  }

  function porcionesActivas(producto) {
    return Array.isArray(producto.porciones)
      ? producto.porciones.filter(porcion => porcion.estado === "ACTIVO")
      : [];
  }

  function precioDesde(producto) {
    const precios = porcionesActivas(producto)
      .map(porcion => precioFinal(producto, porcion))
      .filter(precio => Number.isFinite(precio));

    return precios.length
      ? Math.min(...precios)
      : Number(producto.precioBase || 0);
  }

  function crearCompra(producto) {
    const bloque = document.createElement("div");
    bloque.className = "compra-producto";
    const porciones = porcionesActivas(producto).slice().sort((a, b) => Number(a.porciones) - Number(b.porciones));

    const etiqueta = document.createElement("label");
    etiqueta.textContent = "Porción";
    const selector = document.createElement("select");
    selector.setAttribute("aria-label", `Porción para ${producto.nombre}`);
    if (!porciones.length) {
      const opcionVacia = document.createElement("option");
      opcionVacia.value = "";
      opcionVacia.textContent = "Sin porciones disponibles";
      opcionVacia.disabled = true;
      opcionVacia.selected = true;
      selector.appendChild(opcionVacia);
      selector.disabled = true;
    }
    porciones.forEach(porcion => {
      const opcion = document.createElement("option");
      opcion.value = String(porcion.idProductoPorcion);
      opcion.textContent = `${porcion.porciones} porciones · ${utils.formatearMoneda(precioFinal(producto, porcion))}`;
      selector.appendChild(opcion);
    });
    etiqueta.appendChild(selector);
    bloque.appendChild(etiqueta);

    const fila = document.createElement("div");
    fila.className = "compra-producto-acciones";
    const cantidad = document.createElement("input");
    cantidad.type = "number";
    cantidad.min = "1";
    cantidad.max = "99";
    cantidad.value = "1";
    cantidad.setAttribute("aria-label", `Cantidad de ${producto.nombre}`);
    const boton = utils.crearElementoSeguro("button", "Agregar al carrito", "btn-agregar-carrito");
    boton.type = "button";
    boton.disabled = porciones.length === 0;
    boton.addEventListener("click", () => {
      const porcion = porciones.find(item => String(item.idProductoPorcion) === selector.value);
      const unidades = Math.max(1, Math.min(99, Math.trunc(Number(cantidad.value) || 1)));
      if (!porcion) return;
      window.PastelarteCarrito.agregar({
        idProducto: producto.idProducto,
        idProductoPorcion: porcion.idProductoPorcion,
        cantidad: unidades,
        nombre: producto.nombre,
        imagen: producto.imagen,
        precioBaseEstimado: producto.precioBase,
        porcion: { porciones: porcion.porciones, precioAdicional: porcion.precioAdicional }
      });
      utils.establecerMensaje(mensaje, `${unidades} ${unidades === 1 ? "producto agregado" : "productos agregados"} al carrito.`, "success");
    });
    fila.append(cantidad, boton);
    bloque.appendChild(fila);

    const personalizar = utils.crearElementoSeguro("a", "Personalizar este producto", "link-personalizar-producto");
    personalizar.href = `personalizar.html?producto=${encodeURIComponent(producto.idProducto)}`;
    bloque.appendChild(personalizar);
    const mensaje = document.createElement("p");
    mensaje.className = "mensaje-formulario";
    mensaje.hidden = true;
    mensaje.setAttribute("aria-live", "polite");
    bloque.appendChild(mensaje);
    return bloque;
  }

  function crearTarjeta(producto) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "card producto-card";
    tarjeta.dataset.idProducto = String(producto.idProducto);

    const imagen = document.createElement("img");
    imagen.className = "producto-imagen";
    imagen.src = utils.resolverImagen(producto.imagen);
    imagen.alt = producto.nombre ? `Fotografía de ${producto.nombre}` : "Producto de Pastelarte";
    imagen.loading = "lazy";
    imagen.addEventListener("error", () => {
      if (imagen.dataset.usandoAlternativa) return;
      imagen.dataset.usandoAlternativa = "true";
      imagen.src = utils.resolverImagen(null);
    });
    tarjeta.appendChild(imagen);

    const contenido = document.createElement("div");
    contenido.className = "producto-contenido";
    contenido.appendChild(utils.crearElementoSeguro("p", etiquetaCategoria(producto.categoria), "producto-categoria"));
    contenido.appendChild(utils.crearElementoSeguro("h2", producto.nombre || "Producto sin nombre"));
    if (producto.descripcion) {
      contenido.appendChild(utils.crearElementoSeguro("p", producto.descripcion, "producto-descripcion"));
    }

    contenido.appendChild(utils.crearElementoSeguro(
      "p",
      `Desde ${utils.formatearMoneda(precioDesde(producto))}`,
      "precio"
    ));

    if (api.obtenerUsuario()?.rol !== "ADMIN") contenido.appendChild(crearCompra(producto));

    tarjeta.appendChild(contenido);
    return tarjeta;
  }

  async function cargarCatalogo(categoria, idContenedor) {
    const contenedor = document.getElementById(idContenedor);
    if (!contenedor) return;

    const cargar = () => cargarCatalogo(categoria, idContenedor);
    contenedor.replaceChildren(crearEstado("Cargando productos…", "cargando"));
    contenedor.setAttribute("aria-busy", "true");

    try {
      const respuesta = categoria
        ? await api.productos.listarPorCategoria(categoria)
        : await api.productos.listar();
      const productosActivos = Array.isArray(respuesta)
        ? respuesta.filter(producto => producto.estado === "ACTIVO")
        : [];

      if (!productosActivos.length) {
        contenedor.replaceChildren(crearEstado("Todavía no hay productos disponibles en esta categoría.", "vacio"));
        return;
      }

      const fragmento = document.createDocumentFragment();
      productosActivos.forEach(producto => fragmento.appendChild(crearTarjeta(producto)));
      contenedor.replaceChildren(fragmento);
    } catch (error) {
      console.error("No fue posible cargar el catálogo.", error);
      contenedor.replaceChildren(crearEstado(error.message || "No se pudo cargar el catálogo.", "error", cargar));
    } finally {
      contenedor.setAttribute("aria-busy", "false");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-catalogo]").forEach(contenedor => {
      cargarCatalogo(contenedor.dataset.categoria || "", contenedor.id);
    });
  });

  window.cargarCatalogo = cargarCatalogo;
})();
