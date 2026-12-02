// Código de la página de la encuesta en Wix (Velo). Pegar en el panel de código de esa página.
// Requisitos: el bloque HTML se llama #encuesta y existe la colección CMS "Import15" (Encuesta Baztango 20)
// con permiso "Cualquiera puede añadir contenido" (formulario).
import wixData from "wix-data";
import wixLocation from "wix-location";

const COLECCION = "Import15"; // Encuesta Baztango 20: identificador confirmado en Wix

// Solo se guardan estos campos (lo demás se ignora)
const TEXTO = ["idioma", "pack", "ediciones", "tanda", "repetirHotel", "notaHotel", "ritmo", "momento", "mejoras", "sugerencias", "tomoClases", "clasesNiveles", "prefVespertina", "prefCubano", "formatoClases", "djsRepetir", "djPropuesto1", "djPropuesto2", "djPropuesto3", "sugCoctel", "sugTxakoli", "sugComida", "sugDesayuno", "sugPension", "volver", "email"];
const SI_NO = ["alojadoHotel", "consentimiento"];
const NUMERO = [
  "nps",
  "mJue", "mVie", "mSab", "mBienvenida", "mVespertina", "mAtardecer",
  "claseA", "claseB", "coctel", "sidra", "txakoli", "comida",
  "pista", "sonido", "ambiente", "organizacionAntes", "organizacionDurante", "informacion", "reserva", "calidadPrecio",
  "hHabitacion", "hLimpieza", "hPersonal", "hParking", "hDesayuno", "hPension", "hMismoTecho",
  "xLlegada", "xParking", "xInformacion", "xParte"
];

function limpiar(p) {
  const out = {};
  if (typeof p.clientId !== "string" || !/^[A-Za-z0-9_+.-]{1,100}$/.test(p.clientId)) throw new Error("Falta el código de entrada");
  if (!["personalizada-v1", "personalizada-v2", "personalizada-v3"].includes(p.surveyVersion)) throw new Error("Versión de encuesta no válida");
  const profile = JSON.parse(p.surveyProfile || "null");
  const allowed = new Set(["mJue","mVie","mSab","mBienvenida","mVespertina","mAtardecer","coctel","sidra","txakoli","claseA","claseB","hotel","breakfast","dJue","lVie","dVie","lSab","dSab","lDom","dExtra"]);
  if (!profile || Object.keys(profile).sort().join(",") !== "i,p,v,x,y" || profile.v !== 1 ||
      !/^20\d{2}$/.test(profile.y) || typeof profile.p !== "string" || !profile.p.trim() || profile.p.length > 100) throw new Error("Perfil inválido");
  for (const key of ["i","x"]) if (!Array.isArray(profile[key]) || profile[key].length > allowed.size ||
      profile[key].some(c => !allowed.has(c)) || new Set(profile[key]).size !== profile[key].length) throw new Error("Actividades inválidas");
  if (profile.i.some(c => profile.x.includes(c))) throw new Error("Actividades duplicadas");
  const rights = new Set([...profile.i, ...profile.x]);
  const meals = ["dJue","lVie","dVie","lSab","dSab","lDom","dExtra"].some(c=>rights.has(c));
  const classes = rights.has("claseA") || rights.has("claseB");
  const applicable = key => {
    if (allowed.has(key)) return rights.has(key);
    if (key === "comida") return false;
    if (key === "hPension") return meals;
    if (key === "hDesayuno") return rights.has("breakfast");
    if (key.startsWith("h") || key === "notaHotel" || key === "repetirHotel") return rights.has("hotel");
    if (["formatoClases","clasesNiveles","sugerencias"].includes(key)) return classes;
    return true;
  };
  out.clientId = p.clientId;
  out.surveyVersion = p.surveyVersion;
  out.surveyProfile = JSON.stringify(profile);
  for (const k of TEXTO) if (applicable(k) && typeof p[k] === "string" && p[k].trim()) out[k] = p[k].trim().slice(0, 1500);
  for (const k of SI_NO) out[k] = p[k] === true;
  for (const k of NUMERO) {
    const n = p[k];
    if (applicable(k) && typeof n === "number" && Number.isInteger(n) && n >= (k === "nps" ? 0 : 1) && n <= (k === "nps" ? 10 : 5)) out[k] = n;
  }
  out.alojadoHotel = rights.has("hotel");
  out.pack = profile.p;
  if (["personalizada-v2", "personalizada-v3"].includes(out.surveyVersion)) {
    for (const key of ["formatoClases", "clasesNiveles", "sugerencias"]) delete out[key];
  }
  if (out.surveyVersion === "personalizada-v3") {
    for (const key of ["informacion", "reserva", "calidadPrecio"]) delete out[key];
  } else {
    delete out.organizacionAntes;
    delete out.organizacionDurante;
  }
  out.tomoClases = classes ? "Sí" : "No";
  if (!out.consentimiento) delete out.email;
  return out;
}

$w.onReady(function () {
  const lang = String(wixLocation.query.lang || "").toLowerCase();
  if (["es", "eu", "en", "fr", "de"].includes(lang)) {
    $w("#encuesta").src = "https://joteiza003.github.io/baztango-encuesta/personalizada/wix/bloque-html.html?lang=" + lang +
      (typeof wixLocation.query.p === "string" ? "&p=" + encodeURIComponent(wixLocation.query.p.slice(0,1801)) : "");
  }
  $w("#encuesta").onMessage(async (event) => {
    const d = event.data;
    if (!d || d.type !== "bz-submit" || !d.payload) return;
    try {
      await wixData.insert(COLECCION, limpiar(d.payload));
      $w("#encuesta").postMessage({ type: "bz-ack", id: d.id, ok: true });
    } catch (err) {
      console.error("Encuesta Baztango:", err);
      $w("#encuesta").postMessage({ type: "bz-ack", id: d.id, ok: false });
    }
  });
});

