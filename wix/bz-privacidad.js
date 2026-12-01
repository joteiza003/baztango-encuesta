// Componente de Wix (Custom Element): muestra la política de privacidad de Baztango a pantalla completa.
// En Wix: archivo public/custom-elements/bz-privacidad.js · nombre de etiqueta: bz-privacidad
// No necesita código de página (Velo): solo carga la página publicada en GitHub Pages.
(function () {
  if (customElements.get("bz-privacidad")) return;

  var URL_PRIVACIDAD = "https://joteiza003.github.io/baztango-encuesta/privacidad.html";
  var ROOT = "data-bz-privacidad";

  class BZPrivacidad extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }

    connectedCallback() {
      if (!this.frame) {
        this.shadowRoot.innerHTML =
          "<style>" +
          ":host{display:block!important;position:fixed!important;top:0!important;left:0!important;" +
          "width:100vw!important;height:100vh!important;height:100dvh!important;" +
          "max-width:none!important;max-height:none!important;margin:0!important;z-index:10;background:#05060a}" +
          "iframe{display:block;width:100%;height:100%;border:0;background:#05060a}" +
          "</style>" +
          '<iframe title="Baztango · Política de privacidad"></iframe>';
        this.frame = this.shadowRoot.querySelector("iframe");
        // Pasa el idioma de la URL de Wix (?lang=eu) a la política
        // Castellano por defecto; "t" evita que el navegador muestre una versión antigua guardada
        var lang = String(new URLSearchParams(location.search).get("lang") || "").toLowerCase();
        if (["es", "eu", "en", "fr", "de"].indexOf(lang) < 0) lang = "es";
        this.frame.src = URL_PRIVACIDAD + "?lang=" + lang + "&t=" + Date.now() + (location.hash || "");
      }

      // Quita la barra de desplazamiento de la página de Wix: el scroll lo hace la política
      if (!this.pageStyle) {
        this.pageStyle = document.createElement("style");
        this.pageStyle.textContent =
          "html[" + ROOT + "],html[" + ROOT + "] body{margin:0!important;height:100%!important;" +
          "overflow:hidden!important;background:#05060a!important}";
      }
      document.head.appendChild(this.pageStyle);
      document.documentElement.setAttribute(ROOT, "");
    }

    disconnectedCallback() {
      document.documentElement.removeAttribute(ROOT);
      if (this.pageStyle) this.pageStyle.remove();
    }
  }

  customElements.define("bz-privacidad", BZPrivacidad);
})();
