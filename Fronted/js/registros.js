(function () {
  "use strict";
  const api = window.PastelarteApi;
  const utils = window.PastelarteUtils;

  function retornoSeguro() {
    const destino = new URLSearchParams(window.location.search).get("returnTo") || "";
    return /^[a-z0-9-]+\.html(?:\?[^#]*)?$/i.test(destino) ? destino : null;
  }

  function mostrarRegistro() {
    document.getElementById("loginSection").style.display = "none";
    document.getElementById("registroSection").style.display = "block";
    utils.establecerMensaje(document.getElementById("authMessage"), "");
  }

  function mostrarLogin() {
    document.getElementById("loginSection").style.display = "block";
    document.getElementById("registroSection").style.display = "none";
    utils.establecerMensaje(document.getElementById("authMessage"), "");
  }

  function bloquear(formulario, estado) {
    formulario.querySelectorAll("input, button").forEach(control => { control.disabled = estado; });
  }

  async function registrar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const mensaje = document.getElementById("authMessage");
    const contrasena = document.getElementById("nuevaClave").value;
    if (contrasena !== document.getElementById("confirmarClave").value) {
      utils.establecerMensaje(mensaje, "Las contraseñas no coinciden.", "error"); return;
    }
    if (contrasena.length < 8) {
      utils.establecerMensaje(mensaje, "La contraseña debe tener al menos 8 caracteres.", "error"); return;
    }
    const datos = {
      nombre: document.getElementById("nuevoNombre").value.trim(),
      correo: document.getElementById("nuevoCorreo").value.trim(),
      contrasena,
      direccion: document.getElementById("direccion").value.trim(),
      telefono: document.getElementById("telefono").value.trim()
    };
    bloquear(formulario, true);
    utils.establecerMensaje(mensaje, "Creando tu cuenta…", "info");
    try {
      await api.auth.registro(datos);
      document.getElementById("usuario").value = datos.correo;
      formulario.reset();
      mostrarLogin();
      utils.establecerMensaje(mensaje, "Cuenta creada. Ya puedes iniciar sesión.", "success");
    } catch (error) {
      utils.establecerMensaje(mensaje, error.message, "error");
    } finally { bloquear(formulario, false); }
  }

  async function iniciarSesion(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const mensaje = document.getElementById("authMessage");
    bloquear(formulario, true);
    utils.establecerMensaje(mensaje, "Verificando tus datos…", "info");
    try {
      const respuesta = await api.auth.login({
        correo: document.getElementById("usuario").value.trim(),
        contrasena: document.getElementById("clave").value
      });
      api.guardarSesion(respuesta.token, respuesta.usuario);
      const usuario = await api.auth.actual();
      api.actualizarUsuario(usuario);
      window.location.href = usuario.rol === "ADMIN" ? "admin.html" : (retornoSeguro() || "index.html");
    } catch (error) {
      utils.establecerMensaje(mensaje, error.message, "error");
    } finally { bloquear(formulario, false); }
  }

  window.mostrarRegistro = mostrarRegistro;
  window.mostrarLogin = mostrarLogin;
  document.addEventListener("DOMContentLoaded", () => {
    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get("sesion") === "expirada") {
      utils.establecerMensaje(
        document.getElementById("authMessage"),
        "Tu sesión terminó. Inicia sesión nuevamente.",
        "error"
      );
    }
    const usuario = api.obtenerUsuario();
    if (api.obtenerToken() && usuario) {
      window.location.replace(usuario.rol === "ADMIN" ? "admin.html" : (retornoSeguro() || "index.html")); return;
    }
    document.getElementById("formLogin")?.addEventListener("submit", iniciarSesion);
    document.getElementById("formRegistro")?.addEventListener("submit", registrar);
  });
})();
