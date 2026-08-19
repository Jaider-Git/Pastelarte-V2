(function () {
  "use strict";
  const api = window.PastelarteApi;
  const PAGINAS_PROTEGIDAS = new Set(["perfil.html", "pago.html"]);
  const paginaActual = () => window.location.pathname.split("/").pop() || "index.html";

  function adaptarNavegacion(usuario) {
    const autenticado = Boolean(usuario && api.obtenerToken());
    document.querySelectorAll(".btn-login").forEach(el => { el.style.display = autenticado ? "none" : "inline-flex"; });
    document.querySelectorAll("#userMenu").forEach(el => { el.style.display = autenticado ? "flex" : "none"; });
    document.querySelectorAll("#nombreUsuario").forEach(el => { el.textContent = usuario?.nombre || ""; });
    const esAdmin = usuario?.rol === "ADMIN";
    document.querySelectorAll("#linkGestion").forEach(el => { el.style.display = esAdmin ? "inline-block" : "none"; });
    document.querySelectorAll(".ver-carrito, a[href='personalizar.html']").forEach(el => { el.style.display = esAdmin ? "none" : "inline-block"; });
    document.querySelectorAll("#menuUsuario a[href='perfil.html']").forEach(el => {
      el.textContent = esAdmin ? "Panel de administración" : "Mi perfil";
      el.href = esAdmin ? "admin.html" : "perfil.html";
    });
    const panel = document.getElementById("panelAdmin");
    const denegado = document.getElementById("accesoDenegado");
    if (panel && denegado) {
      panel.style.display = esAdmin ? "block" : "none";
      denegado.style.display = esAdmin ? "none" : "block";
    }
  }

  function configurarMenus() {
    document.querySelectorAll("#btnUsuario").forEach(boton => {
      const menu = boton.parentElement?.querySelector("#menuUsuario");
      if (menu) boton.addEventListener("click", evento => { evento.stopPropagation(); menu.classList.toggle("mostrar"); });
    });
    document.addEventListener("click", () => document.querySelectorAll("#menuUsuario.mostrar").forEach(menu => menu.classList.remove("mostrar")));
    document.querySelectorAll("#cerrarSesion").forEach(enlace => enlace.addEventListener("click", evento => {
      evento.preventDefault(); api.limpiarSesion("logout"); window.location.href = "login.html";
    }));
  }

  function protegerPagina(usuario) {
    const pagina = paginaActual();
    if (PAGINAS_PROTEGIDAS.has(pagina) && !usuario) {
      window.location.replace(`login.html?returnTo=${encodeURIComponent(pagina)}`);
      return;
    }
    if (pagina === "admin.html" && !usuario) {
      window.location.replace("login.html?returnTo=admin.html");
      return;
    }
    if (pagina === "admin.html" && usuario?.rol !== "ADMIN") {
      window.location.replace("index.html");
    }
  }

  async function inicializar() {
    configurarMenus();
    let usuario = api.obtenerUsuario();
    adaptarNavegacion(usuario);
    protegerPagina(usuario);
    if (!api.obtenerToken()) return;
    try {
      usuario = await api.auth.actual();
      api.actualizarUsuario(usuario);
      adaptarNavegacion(usuario);
      protegerPagina(usuario);
    } catch (error) {
      if (error.estado === 401) {
        adaptarNavegacion(null);
        if (PAGINAS_PROTEGIDAS.has(paginaActual()) || paginaActual() === "admin.html") {
          const pagina = paginaActual();
          window.location.replace(`login.html?sesion=expirada&returnTo=${encodeURIComponent(pagina)}`);
        }
      } else {
        console.warn("No fue posible validar la sesión con el servidor.", error);
      }
    }
  }

  document.addEventListener("DOMContentLoaded", inicializar);
  window.addEventListener("pastelarte:sesion-actualizada", evento => adaptarNavegacion(evento.detail));
  window.addEventListener("pastelarte:sesion-cerrada", () => adaptarNavegacion(null));
})();
