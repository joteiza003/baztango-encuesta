import { LANGS, PACKS, T } from "./i18n.js?v=personalizada1";
import { decodeProfile, hasActivity, hasMeals, hasClasses, packKey, questionApplies, stepsFor, summaryHtml, applyResponseProfile } from './profile.js?v=personalizada1';
import { PROFILE_TEXT } from './profile-labels.js?v=personalizada1';

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------
const PRIVACY_URL = "https://www.joseba-bakartxo.com/privacidad";
const ACK_TIMEOUT_MS = 12000;

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
const params = new URLSearchParams(location.search);
// Castellano por defecto; el enlace del email fija el idioma con ?lang=eu|en|fr|de
let lang = LANGS.includes((params.get("lang") || "").toLowerCase()) ? params.get("lang").toLowerCase() : "es";
let step = 0;            // 0 intro · 1 tu baztango · 2 milongas · 3 clases · 4 encuentros · 5 organización · 6 alojamiento · 7 futuro · 8 gracias
let sending = false;
let parentOrigin = null; // se fija con el saludo del puente de Wix
const answers = {};
let profile = null, profileError = !params.has('p');
if (params.has('p')) {
  try { profile = decodeProfile(params.get('p')); } catch (_) { profileError = true; }
}
if (profile) {
  answers.pack = packKey(profile);
  answers.tomoClases = hasClasses(profile) ? '0' : '1';
}
const profileText = () => PROFILE_TEXT[lang] || PROFILE_TEXT.es;
const app = document.getElementById("app");

// ---------------------------------------------------------------------------
// Definición de preguntas agrupadas (clave estable = nombre de campo en Wix)
// ---------------------------------------------------------------------------
function rawGroups(t, s) {
  const isHotel = profile ? hasActivity(profile, "hotel") : answers.pack === "ep";
  if (s === 2) return [
    [t.gAmanecer, [["mJue", t.jue, "DJ Joseba Pagola · 23:00 – 07:00"], ["mVie", t.vie, "DJ Ignacio Cavalieri · 23:00 – 07:00"], ["mSab", t.sab, "DJ Manuel Rosales · 23:00 – 07:00"]]],
    [t.gTarde, [["mBienvenida", t.bienvenida, `${t.juev} · DJ Gustavo Dicri`], ["mVespertina", t.vespertina, `${t.vier} · DJ Gustavo Dicri`], ["mAtardecer", t.atardecer, `${t.domi} · DJ Joseba Pagola`]]],
    [t.gPista, [["pista", t.pista, t.pistaS], ["sonido", t.sonido, t.sonidoS], ["ambiente", t.ambiente, t.ambienteS]]]
  ];
  if (s === 3) return [
    [t.gClases, [["claseA", t.claseA, `${t.vier} · ${t.ambos}`], ["claseB", t.claseB, `${t.saba} · ${t.ambos}`]]]
  ];
  if (s === 4) return [
    [t.gEncuentro, [["coctel", t.coctel, t.juev], ["sidra", t.sidra, t.saba], ["txakoli", t.txakoli, t.domi], ["comida", t.comida, t.domi]]]
  ];
  if (s === 5) return [
    [t.gOrg, [["informacion", t.info, t.infoS], ["reserva", t.reserva, t.reservaS], ["calidadPrecio", t.precio, t.precioS]]]
  ];
  if (s === 6 && isHotel) return [
    [t.gEstancia, [["hHabitacion", t.habitacion, t.habitacionS], ["hLimpieza", t.limpieza, t.limpiezaS], ["hPersonal", t.personal, t.personalS], ["hParking", t.parking, t.parkingS]]],
    [t.gComida, [["hDesayuno", t.desayuno, t.desayunoS], ["hPension", t.pension, t.pensionS]]],
    [t.gTecho, [["hMismoTecho", t.techo, t.techoS]]]
  ];
  if (s === 6) return [
    [t.gCada, [["xLlegada", t.llegada, t.llegadaS], ["xParking", t.parking, t.parkingS], ["xInformacion", t.infoExt, t.infoExtS], ["xParte", t.parte, t.parteS]]]
  ];
  return [];
}

function groups(t, s) {
  const groups = rawGroups(t, s).map(([label, rows]) => [label,
    rows.filter(([key]) => key !== 'comida' && key !== 'hPension' && questionApplies(profile, key))]);
  if (s === 4 && hasMeals(profile)) groups.push([profileText().meals,
    [['hPension', profileText().mealsQuestion, profileText().mealsHint]]]);
  return groups;
}

// ---------------------------------------------------------------------------
// Piezas de interfaz
// ---------------------------------------------------------------------------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function scale(key, values, extraClass = "") {
  return `<div class="scale ${extraClass}" role="radiogroup">${values.map(([v, label]) => `
    <label class="seg${v === "na" ? " na" : ""}"><input type="radio" name="${key}" value="${v}"${String(answers[key]) === String(v) ? " checked" : ""} aria-label="${esc(label)}"><span>${esc(label)}</span></label>`).join("")}</div>`;
}
function rating(key, t) {
  return scale(key, [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]]);
}
function choice(key, legend, options) {
  return `<fieldset class="q"><legend class="qh">${legend}</legend><div class="opts">${options.map((o, i) => `
    <label class="opt"><input type="radio" name="${key}" value="${i}"${String(answers[key]) === String(i) ? " checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></fieldset>`;
}
function text(key, label, placeholder = "", rows = 3) {
  return `<label class="q"><span class="qh">${label}</span><textarea class="fld" name="${key}" rows="${rows}" maxlength="1500" placeholder="${esc(placeholder)}">${esc(answers[key] || "")}</textarea></label>`;
}
function groupBlock([q, rows], t) {
  if (!rows.length) return "";
  return `<fieldset class="group" data-tilt="3"><legend class="qh">${q}</legend>${rows.map(([key, label, sub, sug]) => `
    <div class="row"><div class="rl"><b>${esc(label)}</b><small>${esc(sub)}</small>${sug ? `
      <details class="sug"${answers[sug] ? " open" : ""}><summary>${esc(t.sugAdd)}</summary>
        <input class="fld" type="text" name="${sug}" maxlength="500" placeholder="${esc(t.phSug)}" aria-label="${esc(label)} · ${esc(t.sugAdd.replace(/^\+\s*/, ""))}" value="${esc(answers[sug] || "")}"></details>` : ""}</div>${rating(key, t)}</div>`).join("")}</fieldset>`;
}
function djBlock(t) {
  return `<fieldset class="q"><legend class="qh">${t.qDjNuevos}</legend><div class="djs-new">${[1, 2, 3].map((n) => `
      <label class="djn"><span>DJ ${n}</span><input class="fld" type="text" name="djPropuesto${n}" maxlength="120" placeholder="${esc(t.phDj)}" value="${esc(answers["djPropuesto" + n] || "")}"></label>`).join("")}</div></fieldset>`;
}
function formatoBlock(t) {
  const radios = t.oClases.slice(0, 2).map((o, i) => `
    <label class="opt"><input type="radio" name="formatoClases" value="${i}"${String(answers.formatoClases) === String(i) ? " checked" : ""}><span>${esc(o)}</span></label>`).join("");
  return `<fieldset class="q"><legend class="qh">${t.qClasesFmt}</legend><div class="opts">${radios}
    <span class="opts-sep" aria-hidden="true">+</span>
    <label class="opt"><input type="checkbox" name="clasesNiveles"${answers.clasesNiveles ? " checked" : ""}><span>${esc(t.oClases[2])}</span></label></div></fieldset>`;
}
const eb = (s) => `<span class="eb">${s}</span>`;

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
function render() {
  const t = T[lang];
  document.documentElement.lang = lang;
  const isHotel = profile ? hasActivity(profile, "hotel") : answers.pack === "ep";
  const stepName = ({ 1: t.steps[1], 2: t.steps[2], 3: t.stepClases, 4: t.stepEncuentros, 5: t.stepOrg, 6: isHotel ? t.steps[4] : t.steps[5], 7: t.steps[6] })[step] || "";
  let body = "";

  if (step === 0) body = `
    <section class="stack">${eb(t.introEb)}<h2>${t.introH}</h2><p class="muted big">${t.introP}</p></section>`;

  if (step === 1 && !profile) body = `
    <section class="stack">${eb(t.steps[1])}
      <fieldset class="q"><legend class="qh">${t.qPack}</legend><div class="packs">${PACKS.map(([id, name]) => `
        <label class="pack"><input type="radio" name="pack" value="${id}"${answers.pack === id ? " checked" : ""}><span>${esc(name || t.packExt)}</span></label>`).join("")}</div></fieldset>
      ${choice("ediciones", t.qEd, t.ed)}</section>`;

  if (step === 1 && profile) body = `<section class="stack">${summaryHtml(profile, lang)}${choice("ediciones", t.qEd, t.ed)}</section>`;

  if (step >= 2 && step <= 6) {
    const head = step === 5 ? `${eb(t.stepOrg)}<h2>${t.orgH}</h2>` : step === 6
      ? `${eb(isHotel ? t.hotelEb : t.extEb)}<h2>${isHotel ? t.hotelH : t.extH}</h2>`
      : eb(stepName);
    const G = groups(t, step).map((g) => groupBlock(g, t));
    body = `<section class="stack">${head}<p class="muted">${profileText().scale}</p>`;
    if (step === 2) body += G[0] + G[1] + G[2] + djBlock(t);
    else if (step === 3) body += (profile ? "" : choice("tomoClases", t.qTomoClases, t.oTomoClases)) + `<div class="reveal-box" data-show-when="tomoClases"${answers.tomoClases === "0" ? "" : " hidden"}>${G[0]}</div>` + formatoBlock(t) + `<label class="q"><span class="qh">${t.qSugerencia}</span><input class="fld" type="text" name="sugerencias" maxlength="500" value="${esc(answers.sugerencias || "")}"></label>`;
    else if (step === 4) body += G.join("");
    else body += G.join("");
    if (step === 2) body += text("tanda", t.qTanda, t.phTanda, 2);
    if (step === 5) body += `<fieldset class="group gold" data-tilt="3"><legend class="qh">${t.qNps}</legend><p class="muted">${t.npsS}</p>
      <div class="scroll">${scale("nps", Array.from({ length: 11 }, (_, i) => [i, String(i)]), "nps")}</div></fieldset>`;
    if (step === 6 && isHotel) body += choice("repetirHotel", t.qRepetir, t.repetir) + text("notaHotel", t.qHotelNota, t.phHotel, 2);
    body += `</section>`;
  }

  if (step === 7) body = `
    <section class="stack">${eb(t.futEb)}<h2>${t.futH}</h2>
      ${text("momento", t.qMomento, t.phMomento, 2)}
      ${text("mejoras", t.qMejora, "", 2)}
      ${choice("volver", t.qVolver, t.volver)}
      <label class="q"><span class="qh">${t.qEmail} <small class="muted">${t.emailS}</small></span><input class="fld" type="email" name="email" maxlength="200" placeholder="tu@email.com" value="${esc(answers.email || "")}"></label>
      <label class="consent"><input type="checkbox" name="consentimiento"${answers.consentimiento ? " checked" : ""}><span>${esc(t.consent)} <a href="${PRIVACY_URL}?lang=${lang}" target="_blank" rel="noopener">${t.privacy}</a></span></label>
    </section>`;

  if (step === 8) body = `
    <section class="stack center done"><img class="art-sm" src="../assets/bruja.webp" alt="">${eb(t.doneEb)}<h2>${t.doneH}</h2><p class="muted big">${t.doneP}</p><p class="sign">Joseba &amp; Bakartxo</p></section>`;

  // Pasos visibles: "Tu estancia" (5) solo para Estado Puro + Hotel
  const flow = visibleSteps();
  const names = { 1: t.steps[1], 2: t.steps[2], 3: t.stepClases, 4: t.stepEncuentros, 5: t.stepOrg, 6: t.steps[4], 7: t.steps[6] };
  const pos = flow.indexOf(step);
  if (step === 0 && profile) body += summaryHtml(profile, lang);
  if (profileError) body = `<section class="stack"><h2>${esc(profileText().invalid)}</h2></section>`;
  const progress = step > 0 && step < 8 ? `
    <nav class="constellation" aria-label="${esc(stepName)} · ${pos + 1} / ${flow.length}" style="--p:${(pos / (flow.length - 1)) * 100}%">
      <div class="track" style="left:${50 / flow.length}%;right:${50 / flow.length}%"><i></i></div>
      <ol>${flow.map((s, i) => {
        const st = s < step ? "done" : s === step ? "now" : "";
        return `<li class="${st}"><button type="button" ${s < step ? `data-goto="${s}"` : "tabindex=\"-1\""} aria-label="${esc(names[s])}"${s === step ? ' aria-current="step"' : ""}>${i + 1}</button><small>${esc(names[s])}</small></li>`;
      }).join("")}</ol>
    </nav>` : "";

  const nav = step < 8 && !profileError ? `
    <nav class="nav">${step > 0 ? `<button type="button" class="btn ghost" data-act="back">${t.back}</button>` : ""}<span class="sp"></span>
      <span class="warn" id="warn" role="alert"></span><span class="pager" id="pager" aria-live="polite"></span>
      <button type="button" class="btn primary" data-act="next"${sending ? " disabled" : ""}>${sending ? t.sending : step === 0 ? t.start : step === 7 ? t.send : t.next}</button></nav>` : "";

  const langs = `<div class="langs" role="group" aria-label="Idioma">${LANGS.map((l) => `<button type="button" data-lang="${l}" aria-pressed="${l === lang}">${l.toUpperCase()}</button>`).join("")}</div>`;
  const header = step === 0 ? `
    <header class="hero">
      ${langs}
      <div class="stage" data-tilt="10"><img class="art" src="../assets/bruja.webp" alt="" width="820" height="843"></div>
      <img class="wordmark" src="../assets/wordmark.webp" alt="Baztango 20" width="900" height="145">
      <div class="date">${t.date}</div>
      <p class="lead">${t.lead}</p>
    </header>` : `
    <header class="topbar"><img class="wordmark" src="../assets/wordmark.webp" alt="Baztango 20" width="900" height="145">${progress}${langs}</header>`;

  app.classList.toggle("intro", step === 0);
  app.classList.toggle("personalized", !!profile);
  app.innerHTML = `
    ${header}
    <main class="card${enterClass ? " " + enterClass : ""}">${body}${nav}<p class="confidential-note">${esc(profileText().notice)}</p></main>
    <footer>${esc(t.footer)}</footer>`;
  enterClass = "";
  paginate();
  if (window.BZFX) { window.BZFX.tilt(app); if (step === 8) setTimeout(() => window.BZFX.burst(), 350); }
}

// ---------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------
app.addEventListener("change", (e) => {
  const el = e.target;
  if (!el.name) return;
  if (el.type === "checkbox") answers[el.name] = el.checked;
  else answers[el.name] = el.value;
  if (el.name === "pack") warn("");
  if (el.name === "tomoClases") {
    const box = app.querySelector('[data-show-when="tomoClases"]');
    if (box) box.hidden = el.value !== "0";
    repaginate(el);
  }
});
app.addEventListener("input", (e) => {
  const el = e.target;
  if (el.name && (el.tagName === "TEXTAREA" || el.type === "text" || el.type === "email")) answers[el.name] = el.value;
});
app.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.lang) { lang = b.dataset.lang; keepPage = page; render(); return; }
  if (b.dataset.goto) { go(Number(b.dataset.goto)); return; }
  if (b.dataset.act === "back") { if (page > 0) return showPage(page - 1, "back"); landOnLast = true; go(neighbour(-1)); }
  if (b.dataset.act === "next") next();
});

function warn(msg) { const w = document.getElementById("warn"); if (w) w.textContent = msg; }
function visibleSteps() {
  return stepsFor(profile, answers.pack === "ep");
}
function neighbour(dir) {
  if (step === 0) return 1;
  const f = visibleSteps(), i = f.indexOf(step);
  if (dir > 0) return i < 0 || i === f.length - 1 ? 8 : f[i + 1];
  return i <= 0 ? 0 : f[i - 1];
}
// ---------------------------------------------------------------------------
// Paginación dentro de cada paso: si las preguntas no caben en el alto de la
// pantalla, el paso se reparte en varias páginas para que nunca haya scroll.
// ---------------------------------------------------------------------------
let page = 0, pages = [], landOnLast = false, keepPage = null;
const fits = () => document.documentElement.scrollHeight <= window.innerHeight + 1;
function stackItems() {
  const st = app.querySelector(".card .stack");
  return st ? [...st.children].filter((el) => !el.matches(".eb, p.muted")) : [];
}
function groupOf(el) {
  return el.matches(".group") ? el : el.querySelector(":scope > .group");
}
function applyPage(entries) {
  const items = stackItems();
  items.forEach((el) => el.classList.add("pg-off"));
  items.forEach((el) => { const g = groupOf(el); if (g) g.querySelectorAll(".row").forEach((r) => r.classList.remove("pg-off")); });
  for (const { el, from, to } of entries) {
    el.classList.remove("pg-off");
    const g = groupOf(el);
    if (g && from != null) g.querySelectorAll(".row").forEach((r, i) => r.classList.toggle("pg-off", i < from || i >= to));
  }
}
function paginate(keepEl) {
  const items = stackItems();
  // En móvil (pantallas estrechas) no se pagina: se permite el scroll
  if (step === 0 || step === 8 || !items.length || window.innerWidth < 900) {
    pages = [items.map((el) => ({ el }))]; page = 0; keepPage = null; landOnLast = false;
    applyPage(pages[0]); updatePager(); return;
  }
  app.classList.add("measuring");
  pages = [];
  let cur = [];
  const show = (entries) => applyPage(entries);
  for (const el of items) {
    show(cur.concat({ el }));
    if (fits()) { cur.push({ el }); continue; }
    if (cur.length) { pages.push(cur); cur = []; show([{ el }]); if (fits()) { cur.push({ el }); continue; } }
    // El bloque solo no cabe: si es un grupo de filas, se reparte por filas
    const g = groupOf(el), n = g ? g.querySelectorAll(".row").length : 0;
    if (!g || n < 2) { cur.push({ el }); continue; }
    let from = 0;
    while (from < n) {
      let to = from + 1;
      while (to < n) { show([{ el, from, to: to + 1 }]); if (!fits()) break; to++; }
      const part = { el, from, to };
      if (to >= n) { cur = [part]; } else { pages.push([part]); }
      from = to;
    }
  }
  if (cur.length) pages.push(cur);
  let target = keepPage != null ? keepPage : landOnLast ? pages.length - 1 : 0;
  if (keepEl) {
    const top = keepEl.closest(".card .stack > *");
    const i = pages.findIndex((p) => p.some((x) => x.el === top));
    if (i >= 0) target = i;
  }
  keepPage = null; landOnLast = false;
  page = Math.max(0, Math.min(pages.length - 1, target));
  applyPage(pages[page]);
  app.classList.remove("measuring");
  updatePager();
}
function showPage(p, dir) {
  page = Math.max(0, Math.min(pages.length - 1, p));
  const st = app.querySelector(".card .stack");
  applyPage(pages[page]);
  if (st) { st.classList.remove("pg-next", "pg-back"); void st.offsetWidth; st.classList.add("pg-" + dir); }
  warn("");
  updatePager();
  window.scrollTo({ top: 0 });
}
function updatePager() {
  const t = T[lang], el = document.getElementById("pager"), btn = app.querySelector('[data-act="next"]');
  if (el) el.textContent = pages.length > 1 ? `${page + 1} / ${pages.length}` : "";
  if (btn && !sending && step > 0) btn.textContent = step === 7 && page === pages.length - 1 ? t.send : t.next;
}
function repaginate(el) {
  requestAnimationFrame(() => paginate(el));
}
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { const first = ((pages[page] || [])[0] || {}).el; paginate(first); }, 180);
});
app.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("details.sug")) repaginate(e.target); }, true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => paginate(((pages[page] || [])[0] || {}).el));

let enterClass = "", moving = false;
function go(s) {
  s = Math.max(0, Math.min(8, s));
  if (moving || s === step) return;
  const dir = s > step ? "next" : "back";
  const card = app.querySelector(".card");
  const reduce = window.BZFX && window.BZFX.reduce;
  const swap = () => {
    step = s; page = 0; enterClass = "enter-" + dir; moving = false; render();
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  if (!card || reduce) return swap();
  moving = true;
  card.classList.add("leave-" + dir);
  setTimeout(swap, 300);
}

function next() {
  if (profileError) return;
  const t = T[lang];
  if (step === 1 && !answers.pack && (pages[page] || []).some((x) => x.el.querySelector(".packs"))) return warn(t.needPack);
  if (page < pages.length - 1) return showPage(page + 1, "next");
  if (step === 1 && !answers.pack) return warn(t.needPack);
  if (step === 7) {
    if ((answers.email || "").trim() && !answers.consentimiento) return warn(t.needConsent);
    return submit();
  }
  go(neighbour(1));
}

// ---------------------------------------------------------------------------
// Envío: la encuesta habla con el puente del bloque HTML de Wix (wix/bloque-html.html),
// que reenvía la respuesta al código de página Velo (wix/pagina-encuesta.js).
// ---------------------------------------------------------------------------
function payload() {
  const t = T.es;
  const isHotel = profile ? hasActivity(profile, "hotel") : answers.pack === "ep";
  const num = (k) => (answers[k] === undefined || answers[k] === "na" ? null : Number(answers[k]));
  const opt = (k, list) => (answers[k] === undefined ? null : list[Number(answers[k])]);
  const str = (k, max = 1500) => ((answers[k] || "").trim().slice(0, max) || null);
  const out = {
    idioma: lang,
    pack: (PACKS.find(([id]) => id === answers.pack) || [])[1] || t.packExt,
    alojadoHotel: isHotel,
    ediciones: opt("ediciones", t.ed),
    tanda: str("tanda"),
    nps: num("nps"),
    repetirHotel: isHotel ? opt("repetirHotel", t.repetir) : null,
    notaHotel: isHotel ? str("notaHotel") : null,
    momento: str("momento"),
    mejoras: str("mejoras"),
    sugerencias: str("sugerencias", 500),
    tomoClases: opt("tomoClases", t.oTomoClases),
    formatoClases: opt("formatoClases", t.oClases),
    clasesNiveles: answers.clasesNiveles ? "Sí" : null,
    djPropuesto1: str("djPropuesto1", 120),
    djPropuesto2: str("djPropuesto2", 120),
    djPropuesto3: str("djPropuesto3", 120),
    volver: opt("volver", t.volver),
    email: answers.consentimiento ? str("email", 200) : null,
    consentimiento: !!answers.consentimiento && !!str("email", 200)
  };
  for (const s of visibleSteps().filter((n) => n >= 2 && n <= 6)) for (const [, rows] of groups(t, s)) for (const [key] of rows) out[key] = num(key);
  if (answers.tomoClases !== "0") { out.claseA = null; out.claseB = null; }
  return applyResponseProfile(out, profile);
}

const pending = new Map();
function submit() {
  if (!profile || profileError) return warn(profileText().invalid);
  const t = T[lang];
  if (window.parent === window) { warn(t.error); return; }
  sending = true; keepPage = page; render();
  const id = Math.random().toString(36).slice(2);
  const timer = setTimeout(() => { pending.delete(id); sending = false; keepPage = page; render(); warn(t.error); }, ACK_TIMEOUT_MS);
  pending.set(id, timer);
  // Con el puente de Wix conocemos su origen; si la encuesta está incrustada directamente, se envía a la página padre.
  window.parent.postMessage({ type: "bz-submit", id, payload: payload() }, parentOrigin || "*");
}

window.addEventListener("message", (e) => {
  const d = e.data;
  if (!d || typeof d !== "object" || e.source !== window.parent) return;
  if (d.type === "bz-hello") { parentOrigin = e.origin; return; }
  if (d.type === "bz-ack" && (!parentOrigin || e.origin === parentOrigin) && pending.has(d.id)) {
    clearTimeout(pending.get(d.id)); pending.delete(d.id); sending = false;
    if (d.ok) go(8); else { keepPage = page; render(); warn(T[lang].error); }
  }
});

render();

