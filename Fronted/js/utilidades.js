(function () {
  "use strict";

  const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  });

  function formatearMoneda(valor) {
    return formatoMoneda.format(Number(valor) || 0);
  }

  function resolverImagen(ruta, alternativa = "imagen/LOGO1.png") {
    if (!ruta) return alternativa;
    const valor = String(ruta).trim().replaceAll("\\", "/");
    if (!valor || /^data:|^blob:/i.test(valor)) return alternativa;
    if (/^https?:\/\//i.test(valor)) return valor;
    if (/^[a-z][a-z0-9+.-]*:/i.test(valor)) return alternativa;

    const relativa = valor
      .replace(/^\.\//, "")
      .replace(/^\//, "")
      .replace(/^Fronted\//i, "");

    const imagenProducto = relativa.match(/^productos\/([^/]+)$/i);
    if (imagenProducto && window.PastelarteConfig?.apiBaseUrl) {
      return `${window.PastelarteConfig.apiBaseUrl}/productos/imagenes/${encodeURIComponent(imagenProducto[1])}`;
    }

    if (/^uploads\//i.test(relativa) || /^(comprobantes|personalizaciones)\//i.test(relativa)) {
      return alternativa;
    }
    return relativa || alternativa;
  }

  function crearElementoSeguro(etiqueta, texto = "", clase = "") {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    elemento.textContent = texto == null ? "" : String(texto);
    return elemento;
  }

  function establecerMensaje(elemento, mensaje, tipo = "info") {
    if (!elemento) return;
    elemento.textContent = mensaje || "";
    elemento.className = `mensaje-formulario mensaje-formulario--${tipo}`;
    elemento.hidden = !mensaje;
  }

  function validarImagenReferencia(archivo, maximoBytes = window.PastelarteConfig?.maxImagenReferenciaBytes) {
    if (!archivo) return true;
    const tipos = new Set(["image/jpeg", "image/png", "image/webp"]);
    const extensiones = new Set(["jpg", "jpeg", "png", "webp"]);
    const extension = String(archivo.name || "").split(".").pop().toLowerCase();
    if (!tipos.has(archivo.type) || !extensiones.has(extension)) {
      throw new Error("La referencia debe ser JPEG, PNG o WebP.");
    }
    if (Number.isFinite(Number(maximoBytes)) && archivo.size > Number(maximoBytes)) {
      throw new Error("La imagen supera el límite de 5 MB.");
    }
    return true;
  }

  window.PastelarteUtils = Object.freeze({
    formatearMoneda,
    resolverImagen,
    crearElementoSeguro,
    establecerMensaje,
    validarImagenReferencia
  });
})();
