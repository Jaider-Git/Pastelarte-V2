(function () {
  "use strict";

  function iniciar() {
    const formulario = document.getElementById("formContacto");
    if (!formulario) return;
    const confirmacion = document.getElementById("confirmacion");
    const boton = document.getElementById("enviarContacto");

    formulario.addEventListener("submit", async evento => {
      evento.preventDefault();
      boton.disabled = true;
      confirmacion.style.display = "block";
      confirmacion.textContent = "Enviando mensaje…";
      try {
        await window.PastelarteApi.mensajesContacto.crear({
          nombre: document.getElementById("nombre").value.trim(),
          correo: document.getElementById("correo").value.trim(),
          telefono: document.getElementById("telefono").value.trim(),
          mensaje: document.getElementById("mensaje").value.trim()
        });
        confirmacion.textContent = "Tu mensaje ha sido enviado. ¡Gracias por contactarnos!";
        formulario.reset();
      } catch (error) {
        confirmacion.textContent = error.message || "No se pudo enviar tu mensaje. Intenta nuevamente.";
      } finally {
        boton.disabled = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", iniciar);
})();
