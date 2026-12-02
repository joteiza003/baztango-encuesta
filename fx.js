// Baztango 20 · efectos compartidos (encuesta y privacidad)
// Cielo animado, parallax de la luna, tilt 3D, aparición al hacer scroll y lluvia de estrellas.
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Móviles y pantallas táctiles: versión ligera (menos partículas, 30 fps, sin parallax)
  var lite = !!(window.matchMedia && (matchMedia("(hover: none)").matches || matchMedia("(pointer: coarse)").matches)) || innerWidth < 900;
  var RED = "229,50,43", GREEN = "146,195,65", CREAM = "246,236,217";

  // ---------------------------------------------------------------- cielo
  function sky() {
    var c = document.getElementById("sky");
    if (!c) return;
    var x = c.getContext("2d"), dpr = lite ? 1 : Math.min(2, window.devicePixelRatio || 1), W, H, parts = [], bursts = [];
    // Estrellas pre-dibujadas (con su halo) una sola vez: dibujar sombras en cada fotograma es muy caro
    var sprites = {};
    function sprite(col) {
      if (sprites[col]) return sprites[col];
      var S = 64, cv = document.createElement("canvas"), g = cv.getContext("2d"), s = S * 0.22;
      cv.width = cv.height = S;
      g.translate(S / 2, S / 2); g.fillStyle = "rgb(" + col + ")"; g.shadowColor = "rgba(" + col + ",.8)"; g.shadowBlur = s * 1.2;
      g.beginPath();
      for (var i = 0; i < 8; i++) {
        var ang = i * Math.PI / 4, rad = i % 2 ? s * 0.22 : s;
        g.lineTo(Math.cos(ang - Math.PI / 2) * rad, Math.sin(ang - Math.PI / 2) * rad);
      }
      g.closePath(); g.fill();
      return (sprites[col] = cv);
    }
    function size() {
      W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
      c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px";
      var n = Math.round(Math.min(lite ? 34 : 90, innerWidth * innerHeight / (lite ? 12000 : 16000)));
      parts = Array.from({ length: n }, mk);
    }
    function mk() {
      var r = Math.random();
      return {
        x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 0.9,
        k: r < 0.22 ? "star" : r < 0.55 ? "dot-red" : r < 0.8 ? "dot-green" : "dust",
        s: (r < 0.22 ? 5 + Math.random() * 7 : 1 + Math.random() * 2.4) * dpr,
        p: Math.random() * Math.PI * 2, v: 0.15 + Math.random() * 0.35
      };
    }
    function star(px, py, s, col, a) {
      var img = sprite(col), d = s / 0.22;
      x.globalAlpha = a; x.drawImage(img, px - d / 2, py - d / 2, d, d);
    }
    var mx = 0, my = 0;
    addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    var lastT = 0;
    function frame(t) {
      requestAnimationFrame(frame);
      if (lite && t - lastT < 32) return; // ~30 fps en móvil
      lastT = t;
      x.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (!reduce) { p.y -= p.v * p.z * dpr; p.x += Math.sin(t / 2400 + p.p) * 0.12 * dpr; }
        if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
        var px = p.x + mx * 26 * p.z * dpr, py = p.y + my * 18 * p.z * dpr;
        var tw = 0.45 + 0.55 * Math.abs(Math.sin(t / 900 * p.v + p.p));
        if (p.k === "star") star(px, py, p.s * (0.8 + tw * 0.3), GREEN, 0.35 + tw * 0.5);
        else {
          x.globalAlpha = p.k === "dust" ? 0.25 * tw : 0.5 * tw;
          x.fillStyle = "rgb(" + (p.k === "dot-red" ? RED : p.k === "dot-green" ? GREEN : CREAM) + ")";
          x.beginPath(); x.arc(px, py, p.s, 0, 7); x.fill();
        }
      }
      for (var j = bursts.length - 1; j >= 0; j--) {
        var b = bursts[j];
        b.vy += 0.06 * dpr; b.x += b.vx; b.y += b.vy; b.life -= 0.012; b.rot += b.vr;
        if (b.life <= 0) { bursts.splice(j, 1); continue; }
        if (b.k === "star") star(b.x, b.y, b.s, b.col, b.life);
        else { x.save(); x.translate(b.x, b.y); x.rotate(b.rot); x.globalAlpha = b.life; x.fillStyle = "rgb(" + b.col + ")";
          x.beginPath(); x.ellipse(0, 0, b.s, b.s * 0.45, 0, 0, 7); x.fill(); x.restore(); }
      }
      x.globalAlpha = 1;
    }
    var resizeT; size(); addEventListener("resize", function () { clearTimeout(resizeT); resizeT = setTimeout(size, 150); });
    requestAnimationFrame(frame);
    window.BZFX.burst = function (cx, cy) {
      if (reduce) return;
      cx = (cx == null ? innerWidth / 2 : cx) * dpr; cy = (cy == null ? innerHeight / 3 : cy) * dpr;
      for (var i = 0; i < 90; i++) {
        var a = Math.random() * Math.PI * 2, sp = (2 + Math.random() * 6) * dpr;
        bursts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3 * dpr, life: 1, rot: a, vr: (Math.random() - 0.5) * 0.2,
          k: Math.random() < 0.4 ? "star" : "leaf", s: (4 + Math.random() * 7) * dpr, col: Math.random() < 0.5 ? RED : GREEN });
      }
    };
  }

  // ---------------------------------------------------------------- parallax (luna y escena)
  function parallax() {
    // Solo con ratón; se escribe en la propia luna (no en <html>, que obliga a recalcular toda la página)
    // y el bucle se detiene cuando la luna llega a su sitio.
    var moon = document.querySelector(".moon");
    if (!moon || reduce || lite) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, sy = -1, running = false;
    function loop() {
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      var y = Math.round(scrollY || 0);
      moon.style.setProperty("--mx", cx.toFixed(4)); moon.style.setProperty("--my", cy.toFixed(4));
      if (y !== sy) { sy = y; moon.style.setProperty("--sy", String(y)); }
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) requestAnimationFrame(loop); else running = false;
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
    addEventListener("pointermove", function (e) { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; kick(); }, { passive: true });
    addEventListener("scroll", kick, { passive: true });
  }

  // ---------------------------------------------------------------- tilt 3D
  function tilt(scope) {
    if (reduce || !matchMedia("(hover: hover)").matches) return;
    (scope || document).querySelectorAll("[data-tilt]").forEach(function (el) {
      if (el._tilt) return; el._tilt = 1;
      var max = parseFloat(el.dataset.tilt) || 8;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--rx", (-py * max).toFixed(2) + "deg");
        el.style.setProperty("--ry", (px * max).toFixed(2) + "deg");
        el.style.setProperty("--gx", ((px + 0.5) * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", ((py + 0.5) * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  // ---------------------------------------------------------------- aparición al hacer scroll
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }) : null;
  function reveal(scope) {
    (scope || document).querySelectorAll("[data-reveal]:not(.in)").forEach(function (el) { io && !reduce ? io.observe(el) : el.classList.add("in"); });
  }

  window.BZFX = { tilt: tilt, reveal: reveal, burst: function () {}, reduce: reduce };
  document.addEventListener("DOMContentLoaded", function () { sky(); parallax(); tilt(); reveal(); });
})();
