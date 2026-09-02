(function () {
  "use strict";

  const TOKEN_KEY = "pastelarte_token";
  const USER_KEY = "pastelarte_usuario";
  const API_BASE = window.PastelarteConfig?.apiBaseUrl;
  if (!API_BASE) throw new Error("Falta cargar js/config.js antes de js/api.js.");

  class ApiError extends Error {
    constructor(mensaje, estado, detalles = null) {
      super(mensaje);
      this.name = "ApiError";
      this.estado = estado;
      this.detalles = detalles;
    }
  }

  function obtenerToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function obtenerUsuario() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }

  function guardarSesion(token, usuario) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    window.dispatchEvent(new CustomEvent("pastelarte:sesion-actualizada", { detail: usuario }));
  }

  function actualizarUsuario(usuario) {
    if (!usuario) return;
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    window.dispatchEvent(new CustomEvent("pastelarte:sesion-actualizada", { detail: usuario }));
  }

  function limpiarSesion(motivo = "logout") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // El carrito se conserva deliberadamente.
    window.dispatchEvent(new CustomEvent("pastelarte:sesion-cerrada", { detail: { motivo } }));
  }

  async function leerRespuesta(respuesta) {
    if (respuesta.status === 204) return null;
    const tipo = respuesta.headers.get("content-type") || "";
    if (tipo.includes("application/json")) return respuesta.json();
    return respuesta.text();
  }

  function mensajePorEstado(estado, cuerpo) {
    const mensajeBackend = cuerpo && typeof cuerpo === "object"
      ? cuerpo.message || cuerpo.mensaje || cuerpo.error
      : typeof cuerpo === "string" ? cuerpo : null;
    if (mensajeBackend) return mensajeBackend;
    return ({
      400: "Revisa la información enviada.",
      401: "Tu sesión no es válida o ha expirado.",
      403: "No tienes permisos para realizar esta acción.",
      404: "No encontramos el recurso solicitado.",
      409: "La operación entra en conflicto con información existente."
    })[estado] || `La solicitud no pudo completarse (${estado}).`;
  }

  async function solicitar(ruta, opciones = {}) {
    const { respuestaComo, ...opcionesFetch } = opciones;
    const token = obtenerToken();
    const cabeceras = new Headers(opcionesFetch.headers || {});
    if (!(opcionesFetch.body instanceof FormData) && opcionesFetch.body != null && !cabeceras.has("Content-Type")) {
      cabeceras.set("Content-Type", "application/json");
    }
    if (token) cabeceras.set("Authorization", `Bearer ${token}`);

    let respuesta;
    try {
      respuesta = await fetch(`${API_BASE}${ruta}`, { ...opcionesFetch, headers: cabeceras });
    } catch (error) {
      throw new ApiError("No fue posible conectar con Pastelarte. Verifica que el backend esté iniciado.", 0, error);
    }

    const cuerpo = respuesta.ok && respuestaComo === "blob"
      ? await respuesta.blob()
      : await leerRespuesta(respuesta).catch(() => null);
    if (!respuesta.ok) {
      if (respuesta.status === 401 && token) limpiarSesion("expirada");
      throw new ApiError(mensajePorEstado(respuesta.status, cuerpo), respuesta.status, cuerpo);
    }
    return cuerpo;
  }

  const json = (method, body) => ({ method, body: JSON.stringify(body) });
  const auth = {
    login: datos => solicitar("/auth/login", json("POST", datos)),
    registro: datos => solicitar("/auth/register", json("POST", datos)),
    actual: () => solicitar("/usuarios/me")
  };

  const usuarios = {
    actual: () => solicitar("/usuarios/me"),
    actualizarActual: datos => solicitar("/usuarios/me", json("PUT", datos))
  };

  const productos = {
    listar: () => solicitar("/productos"),
    obtener: idProducto => solicitar(`/productos/${encodeURIComponent(idProducto)}`),
    listarPorCategoria: categoria => solicitar(`/productos/categoria/${encodeURIComponent(categoria)}`)
  };

  const mensajesContacto = {
    crear: datos => solicitar("/mensajes-contacto", json("POST", datos))
  };

  const personalizaciones = {
    subirImagenReferencia: archivo => {
      const datos = new FormData();
      datos.append("archivo", archivo);
      return solicitar("/personalizaciones/imagen-referencia", { method: "POST", body: datos });
    }
  };

  const pedidos = {
    checkout: solicitud => solicitar("/pedidos/checkout", json("POST", solicitud)),
    listarMios: () => solicitar("/pedidos/mis-pedidos"),
    listarMiosOcultos: () => solicitar("/pedidos/mis-pedidos/ocultos"),
    ocultar: idPedido => solicitar(`/pedidos/${encodeURIComponent(idPedido)}/ocultar`, { method: "PATCH" }),
    mostrar: idPedido => solicitar(`/pedidos/${encodeURIComponent(idPedido)}/mostrar`, { method: "PATCH" }),
    obtener: idPedido => solicitar(`/pedidos/${encodeURIComponent(idPedido)}`)
  };

  const pagos = {
    subirComprobante: (idPago, archivo) => {
      const datos = new FormData();
      datos.append("archivo", archivo);
      return solicitar(`/pagos/${encodeURIComponent(idPago)}/comprobante`, { method: "POST", body: datos });
    }
  };

  const admin = {
    analitica: {
      obtener: () => solicitar("/admin/analitica")
    },
    productos: {
      listar: () => solicitar("/admin/productos"),
      crear: datos => solicitar("/admin/productos", json("POST", datos)),
      actualizar: (idProducto, datos) => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}`, json("PUT", datos)),
      cambiarEstado: (idProducto, estado) => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}/estado`, json("PATCH", { estado })),
      eliminar: idProducto => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}`, { method: "DELETE" }),
      crearPorcion: (idProducto, datos) => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}/porciones`, json("POST", datos)),
      actualizarPorcion: (idProducto, idPorcion, datos) => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}/porciones/${encodeURIComponent(idPorcion)}`, json("PUT", datos)),
      cambiarEstadoPorcion: (idProducto, idPorcion, estado) => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}/porciones/${encodeURIComponent(idPorcion)}/estado`, json("PATCH", { estado })),
      eliminarPorcion: (idProducto, idPorcion) => solicitar(`/admin/productos/${encodeURIComponent(idProducto)}/porciones/${encodeURIComponent(idPorcion)}`, { method: "DELETE" }),
      subirImagen: archivo => {
        const datos = new FormData();
        datos.append("archivo", archivo);
        return solicitar("/admin/productos/imagen", { method: "POST", body: datos });
      }
    },
    pedidos: {
      listar: () => solicitar("/admin/pedidos"),
      cambiarEstado: (idPedido, estado) => solicitar(`/admin/pedidos/${encodeURIComponent(idPedido)}/estado`, json("PATCH", { estado })),
      imagenPersonalizacion: (idPedido, idDetalle) => solicitar(`/admin/pedidos/${encodeURIComponent(idPedido)}/detalles/${encodeURIComponent(idDetalle)}/imagen-referencia`, { respuestaComo: "blob" })
    },
    pagos: {
      aprobar: idPago => solicitar(`/admin/pagos/${encodeURIComponent(idPago)}/aprobar`, { method: "POST" }),
      rechazar: idPago => solicitar(`/admin/pagos/${encodeURIComponent(idPago)}/rechazar`, { method: "POST" }),
      comprobante: idPago => solicitar(`/admin/pagos/${encodeURIComponent(idPago)}/comprobante`, { respuestaComo: "blob" })
    },
    clientes: {
      listar: () => solicitar("/admin/clientes")
    },
    mensajes: {
      listar: () => solicitar("/admin/mensajes"),
      cambiarLeido: (idMensaje, leido) => solicitar(`/admin/mensajes/${encodeURIComponent(idMensaje)}/leido`, json("PATCH", { leido }))
    }
  };

  window.PastelarteApi = Object.freeze({
    baseUrl: API_BASE,
    solicitar,
    auth,
    usuarios,
    productos,
    mensajesContacto,
    personalizaciones,
    pedidos,
    pagos,
    admin,
    ApiError,
    obtenerToken,
    obtenerUsuario,
    guardarSesion,
    actualizarUsuario,
    limpiarSesion
  });
})();
