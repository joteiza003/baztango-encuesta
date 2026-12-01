// Componente de Wix (Custom Element): muestra la encuesta a pantalla completa y hace de puente con Velo.
// En Wix: archivo public/custom-elements/bz-encuesta.js · nombre de etiqueta: bz-encuesta
(function () {
  if (customElements.get("bz-encuesta")) return;

  var ORIGIN = "https://joteiza003.github.io";
  var URL_ENCUESTA = ORIGIN + "/baztango-encuesta/personalizada/";
  var ROOT = "data-bz-encuesta";

  class BZEncuesta extends HTMLElement {
    static get observedAttributes() { return ["ack", "survey-context"]; }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.onMessage = this.onMessage.bind(this);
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
          '<iframe title="Baztango 20 · Cuestionario de satisfacción"></iframe>';
        this.frame = this.shadowRoot.querySelector("iframe");
        // Saludo: la encuesta aprende a quién debe responder
        this.frame.addEventListener("load", () => this.frame.contentWindow.postMessage({ type: "bz-hello" }, ORIGIN));
        // Idioma del enlace (?lang=eu) -> encuesta
        // Castellano por defecto; "t" evita que el navegador muestre una versión antigua guardada
        this.updateSurveyUrl();
      }
      window.addEventListener("message", this.onMessage);

      // Quita la barra de desplazamiento de la página mientras la encuesta está visible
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
      window.removeEventListener("message", this.onMessage);
      document.documentElement.removeAttribute(ROOT);
      if (this.pageStyle) this.pageStyle.remove();
    }

    updateSurveyUrl() {
      if (!this.frame) return;
      // Velo conoce la URL real del sitio; el Custom Element puede estar aislado.
      var context = null;
      var value = this.getAttribute("survey-context");
      if (value !== null) {
        try { context = JSON.parse(value); } catch (_) { context = {}; }
      }
      var query = new URLSearchParams(window.location.search);
      var lang = String(context ? context.lang || "" : query.get("lang") || "").toLowerCase();
      if (["es", "eu", "en", "fr", "de"].indexOf(lang) < 0) lang = "es";
      var profile = context ? context.p : query.get("p");
      var target = new URL(URL_ENCUESTA);
      target.searchParams.set("lang", lang);
      target.searchParams.set("t", "personalizada2");
      if (typeof profile === "string") target.searchParams.set("p", profile.length <= 1800 ? profile : "invalid");
      if (this.frame.src !== target.href) this.frame.src = target.href;
    }

    // Respuesta de la encuesta -> código de la página (Velo)
    onMessage(e) {
      var d = e.data;
      if (!this.frame || e.source !== this.frame.contentWindow || e.origin !== ORIGIN) return;
      if (!d || d.type !== "bz-submit") return;
      this.dispatchEvent(new CustomEvent("bz-submit", { detail: d, bubbles: true, composed: true }));
    }

    // Confirmación de Velo (atributo "ack") -> encuesta
    attributeChangedCallback(name, previous, value) {
      if (name === "survey-context") {
        this.updateSurveyUrl();
        return;
      }
      if (name !== "ack" || !value || !this.frame) return;
      var d;
      try { d = JSON.parse(value); } catch (_) { return; }
      if (d && d.type === "bz-ack") this.frame.contentWindow.postMessage(d, ORIGIN);
    }
  }

  customElements.define("bz-encuesta", BZEncuesta);
})();

