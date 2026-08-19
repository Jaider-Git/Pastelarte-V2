(function () {
  "use strict";

  const focosAnteriores = new WeakMap();

  function restaurarScroll() {
    if (!document.querySelector("dialog.modal-pastelarte[open]")) {
      document.body.classList.remove("modal-abierto");
    }
  }

  function registrar(dialogo) {
    if (!dialogo || dialogo.dataset.modalRegistrado === "true") return;
    dialogo.dataset.modalRegistrado = "true";

    dialogo.querySelectorAll("[data-cerrar-modal]").forEach(boton => {
      boton.addEventListener("click", () => dialogo.close());
    });

    dialogo.addEventListener("click", evento => {
      if (evento.target === dialogo) dialogo.close();
    });

    dialogo.addEventListener("close", () => {
      restaurarScroll();
      const focoAnterior = focosAnteriores.get(dialogo);
      focosAnteriores.delete(dialogo);
      if (focoAnterior?.isConnected) focoAnterior.focus({ preventScroll: true });
    });
  }

  function abrir(dialogo, activador) {
    if (!dialogo) return;
    registrar(dialogo);
    focosAnteriores.set(dialogo, activador || document.activeElement);
    if (!dialogo.open) dialogo.showModal();
    document.body.classList.add("modal-abierto");
    requestAnimationFrame(() => {
      const focoInicial = dialogo.querySelector("[data-foco-modal], button, [href], input, select, textarea");
      focoInicial?.focus({ preventScroll: true });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("dialog.modal-pastelarte").forEach(registrar);
  });

  window.PastelarteModal = Object.freeze({ abrir, cerrar: dialogo => dialogo?.open && dialogo.close(), registrar });
})();
