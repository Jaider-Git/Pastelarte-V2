(function () {
  "use strict";

  const pagina = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.body.dataset.pagina = pagina.replace(".html", "");

  const nav = document.querySelector(".header nav");
  const enlaces = nav?.querySelector(".links");

  if (nav && enlaces) {
    if (!enlaces.querySelector('a[href="creaciones.html"]')) {
      const enlaceCreaciones = document.createElement("a");
      enlaceCreaciones.href = "creaciones.html";
      enlaceCreaciones.textContent = "Creaciones";
      const enlacePersonalizar = enlaces.querySelector('a[href="personalizar.html"]');
      enlacePersonalizar?.insertAdjacentElement("afterend", enlaceCreaciones);
    }

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "nav-toggle";
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", "navegacionPrincipal");
    boton.setAttribute("aria-label", "Abrir menú principal");
    boton.innerHTML = "<span aria-hidden=\"true\"></span><span aria-hidden=\"true\"></span><span aria-hidden=\"true\"></span>";
    enlaces.id = "navegacionPrincipal";
    nav.insertBefore(boton, enlaces);

    const cerrar = () => {
      enlaces.classList.remove("abierta");
      boton.classList.remove("activo");
      boton.setAttribute("aria-expanded", "false");
      boton.setAttribute("aria-label", "Abrir menú principal");
      document.body.classList.remove("menu-abierto");
    };

    boton.addEventListener("click", () => {
      const abierta = enlaces.classList.toggle("abierta");
      boton.classList.toggle("activo", abierta);
      boton.setAttribute("aria-expanded", String(abierta));
      boton.setAttribute("aria-label", abierta ? "Cerrar menú principal" : "Abrir menú principal");
      document.body.classList.toggle("menu-abierto", abierta);
    });

    enlaces.querySelectorAll("a").forEach(enlace => {
      const destino = (enlace.getAttribute("href") || "").split("?")[0].toLowerCase();
      enlace.classList.toggle("activo", destino === pagina);
      enlace.addEventListener("click", cerrar);
    });
    document.addEventListener("keydown", evento => { if (evento.key === "Escape") cerrar(); });
    window.addEventListener("resize", () => { if (window.innerWidth > 960) cerrar(); });
  }

  const footer = document.querySelector(".site-footer");
  if (footer) {
    footer.className = "site-footer";
    footer.replaceChildren();
    const contenido = document.createElement("div");
    contenido.className = "footer-contenido";
    contenido.innerHTML = `
      <div class="footer-marca">
        <a href="index.html" class="footer-logo"><img src="imagen/pastel-de-cumpleanos.png" alt=""><span>PastelArte</span></a>
        <p>Repostería artesanal para celebrar momentos que merecen recordarse.</p>
      </div>
      <div><h2>Explora</h2><a href="catalogo.html">Catálogo</a><a href="creaciones.html">Creaciones</a><a href="personalizar.html">Personaliza tu pastel</a><a href="carrito.html">Carrito</a></div>
      <div><h2>Información</h2><a href="sobre.html">Sobre nosotros</a><a href="faq.html">Preguntas frecuentes</a><a href="politicas.html">Políticas</a></div>
      <div><h2>Contacto</h2><p>Cali, Colombia</p><p>312 000 0000</p><a href="mailto:contacto@pastelarte.com">contacto@pastelarte.com</a></div>`;
    const inferior = document.createElement("div");
    inferior.className = "footer-inferior";
    inferior.textContent = `© ${new Date().getFullYear()} PastelArte. Todos los derechos reservados.`;
    footer.append(contenido, inferior);
  }
})();
