(function () {
  "use strict";

  const CLAVE_CARRITO = "pastelarte_carrito_v2";
  const utils = window.PastelarteUtils;

  function numero(valor, alternativa = 0) {
    const resultado = Number(valor);
    return Number.isFinite(resultado) ? resultado : alternativa;
  }

  function crearId() {
    return globalThis.crypto?.randomUUID?.() || `linea-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function normalizarPersonalizacion(personalizacion) {
    if (!personalizacion) return null;
    return {
      tamano: String(personalizacion.tamano || "").trim(),
      sabor: String(personalizacion.sabor || "").trim(),
      tipoDecoracion: String(personalizacion.tipoDecoracion || "NINGUNA"),
      mensaje: String(personalizacion.mensaje || "").trim(),
      descripcion: String(personalizacion.descripcion || "").trim(),
      imagen: personalizacion.imagen ? String(personalizacion.imagen) : null,
      costoExtraEstimado: Math.max(0, numero(personalizacion.costoExtraEstimado))
    };
  }

  function normalizarLinea(linea) {
    const personalizacion = normalizarPersonalizacion(linea.personalizacion);
    const precioBase = Math.max(0, numero(linea.precioBaseEstimado));
    const adicional = Math.max(0, numero(linea.porcion?.precioAdicional));
    const extra = personalizacion?.costoExtraEstimado || 0;
    return {
      lineaId: String(linea.lineaId || crearId()),
      idProducto: numero(linea.idProducto, null),
      idProductoPorcion: numero(linea.idProductoPorcion, null),
      cantidad: Math.max(1, Math.trunc(numero(linea.cantidad, 1))),
      nombre: String(linea.nombre || "Producto"),
      imagen: String(linea.imagen || ""),
      porcion: {
        porciones: Math.max(1, Math.trunc(numero(linea.porcion?.porciones, 1))),
        precioAdicional: adicional
      },
      precioBaseEstimado: precioBase,
      precioUnitarioEstimado: precioBase + adicional + extra,
      personalizacion
    };
  }

  function obtener() {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || "[]");
      return Array.isArray(guardado)
        ? guardado.map(normalizarLinea).filter(linea => linea.idProducto && linea.idProductoPorcion)
        : [];
    } catch {
      localStorage.removeItem(CLAVE_CARRITO);
      return [];
    }
  }

  function guardar(lineas) {
    const carrito = lineas.map(normalizarLinea);
    if (carrito.length) localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    else localStorage.removeItem(CLAVE_CARRITO);
    window.dispatchEvent(new CustomEvent("pastelarte:carrito-actualizado", { detail: carrito }));
    return carrito;
  }

  function firmaConfiguracion(linea) {
    const p = linea.personalizacion;
    return JSON.stringify([
      linea.idProducto, linea.idProductoPorcion, p?.tamano || "", p?.sabor || "",
      p?.tipoDecoracion || "", p?.mensaje || "", p?.descripcion || "", p?.imagen || ""
    ]);
  }

  function agregar(datos) {
    const nueva = normalizarLinea({ ...datos, lineaId: crearId() });
    if (!nueva.idProducto || !nueva.idProductoPorcion) {
      throw new Error("Selecciona un producto y una porción válidos.");
    }
    const carrito = obtener();
    const existente = carrito.find(linea => firmaConfiguracion(linea) === firmaConfiguracion(nueva));
    if (existente) existente.cantidad += nueva.cantidad;
    else carrito.push(nueva);
    guardar(carrito);
    return existente || nueva;
  }

  function cambiarCantidad(lineaId, cantidad) {
    const carrito = obtener();
    const linea = carrito.find(item => item.lineaId === String(lineaId));
    if (!linea) return;
    linea.cantidad = Math.max(1, Math.min(99, Math.trunc(numero(cantidad, 1))));
    guardar(carrito);
  }

  function eliminar(lineaId) {
    guardar(obtener().filter(linea => linea.lineaId !== String(lineaId)));
  }

  function vaciar() {
    guardar([]);
  }

  function cantidadTotal(carrito = obtener()) {
    return carrito.reduce((total, linea) => total + linea.cantidad, 0);
  }

  function totalEstimado(carrito = obtener()) {
    return carrito.reduce((total, linea) => total + linea.precioUnitarioEstimado * linea.cantidad, 0);
  }

  function actualizarContadores(carrito = obtener()) {
    const cantidad = cantidadTotal(carrito);
    document.querySelectorAll(".ver-carrito").forEach(enlace => {
      let contador = enlace.querySelector(".contador-carrito");
      if (!contador) {
        contador = document.createElement("span");
        contador.className = "contador-carrito";
        contador.setAttribute("aria-label", "productos en el carrito");
        enlace.append(" ", contador);
      }
      contador.textContent = String(cantidad);
      contador.hidden = cantidad === 0;
    });
  }

  function crearTexto(etiqueta, valor) {
    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");
    fuerte.textContent = `${etiqueta}: `;
    parrafo.append(fuerte, document.createTextNode(valor));
    return parrafo;
  }

  function renderizar() {
    const contenedor = document.getElementById("carrito-contenido");
    if (!contenedor) return;
    const carrito = obtener();
    contenedor.replaceChildren();

    const acciones = document.getElementById("accionesCarrito");
    if (acciones) acciones.hidden = carrito.length === 0;
    if (!carrito.length) {
      const vacio = document.createElement("div");
      vacio.className = "carrito-vacio";
      vacio.append(
        utils.crearElementoSeguro("h2", "Tu carrito está vacío"),
        utils.crearElementoSeguro("p", "Explora el catálogo y elige la porción ideal para tu ocasión.")
      );
      contenedor.appendChild(vacio);
      return;
    }

    const lista = document.createElement("div");
    lista.className = "lista-carrito";
    carrito.forEach(linea => {
      const articulo = document.createElement("article");
      articulo.className = "item-carrito";
      const imagen = document.createElement("img");
      imagen.src = utils.resolverImagen(linea.imagen);
      imagen.alt = `Fotografía de ${linea.nombre}`;
      imagen.addEventListener("error", () => { imagen.src = utils.resolverImagen(null); }, { once: true });

      const info = document.createElement("div");
      info.className = "info";
      info.append(
        utils.crearElementoSeguro("h2", linea.nombre),
        crearTexto("Porción", `${linea.porcion.porciones} porciones`),
        crearTexto("Precio unitario estimado", utils.formatearMoneda(linea.precioUnitarioEstimado))
      );
      if (linea.personalizacion) {
        const detalles = document.createElement("div");
        detalles.className = "detalle-personalizacion";
        detalles.appendChild(utils.crearElementoSeguro("h3", "Personalización"));
        if (linea.personalizacion.sabor) detalles.appendChild(crearTexto("Sabor", linea.personalizacion.sabor));
        detalles.appendChild(crearTexto("Decoración", linea.personalizacion.tipoDecoracion.replaceAll("_", " ")));
        if (linea.personalizacion.mensaje) detalles.appendChild(crearTexto("Mensaje", linea.personalizacion.mensaje));
        if (linea.personalizacion.descripcion) detalles.appendChild(crearTexto("Descripción", linea.personalizacion.descripcion));
        if (linea.personalizacion.imagen) detalles.appendChild(crearTexto("Referencia", "Imagen privada adjunta"));
        info.appendChild(detalles);
      }

      const controles = document.createElement("div");
      controles.className = "controles-linea";
      const etiquetaCantidad = document.createElement("label");
      etiquetaCantidad.textContent = "Cantidad";
      const cantidad = document.createElement("input");
      cantidad.type = "number";
      cantidad.min = "1";
      cantidad.max = "99";
      cantidad.value = String(linea.cantidad);
      cantidad.setAttribute("aria-label", `Cantidad de ${linea.nombre}`);
      cantidad.addEventListener("change", () => cambiarCantidad(linea.lineaId, cantidad.value));
      etiquetaCantidad.appendChild(cantidad);
      const subtotal = utils.crearElementoSeguro("p", utils.formatearMoneda(linea.precioUnitarioEstimado * linea.cantidad), "subtotal-linea");
      const quitar = utils.crearElementoSeguro("button", "Eliminar", "btn-quitar-item");
      quitar.type = "button";
      quitar.addEventListener("click", () => eliminar(linea.lineaId));
      controles.append(etiquetaCantidad, subtotal, quitar);
      articulo.append(imagen, info, controles);
      lista.appendChild(articulo);
    });

    const resumen = document.createElement("aside");
    resumen.className = "resumen-carrito";
    resumen.append(
      utils.crearElementoSeguro("span", "Subtotal estimado"),
      utils.crearElementoSeguro("strong", utils.formatearMoneda(totalEstimado(carrito)))
    );
    contenedor.append(lista, resumen);
  }

  window.PastelarteCarrito = Object.freeze({
    clave: CLAVE_CARRITO, obtener, agregar, cambiarCantidad, eliminar, vaciar,
    cantidadTotal, totalEstimado, renderizar
  });

  document.addEventListener("DOMContentLoaded", () => {
    actualizarContadores();
    renderizar();
    document.getElementById("vaciarCarrito")?.addEventListener("click", vaciar);
  });
  window.addEventListener("pastelarte:carrito-actualizado", evento => {
    actualizarContadores(evento.detail);
    renderizar();
  });
})();
