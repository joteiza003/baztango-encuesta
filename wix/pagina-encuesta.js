// Código de la página de la encuesta en Wix (Velo). Pegar en el panel de código de esa página.
// Requisitos: el bloque HTML se llama #encuesta y existe la colección CMS "EncuestaBaztango20"
// con permiso "Cualquiera puede añadir contenido" (formulario).
import wixData from "wix-data";
import wixLocation from "wix-location";

const COLECCION = "EncuestaBaztango20";

// Solo se guardan estos campos (lo demás se ignora)
const TEXTO = ["idioma", "pack", "ediciones", "tanda", "repetirHotel", "notaHotel", "ritmo", "momento", "mejoras", "sugerencias", "tomoClases", "clasesNiveles", "prefVespertina", "prefCubano", "formatoClases", "djsRepetir", "djPropuesto1", "djPropuesto2", "djPropuesto3", "sugCoctel", "sugTxakoli", "sugComida", "sugDesayuno", "sugPension", "volver", "email"];
const SI_NO = ["alojadoHotel", "consentimiento"];
const NUMERO = [
  "nps",
  "mJue", "mVie", "mSab", "mBienvenida", "mVespertina", "mAtardecer",
  "claseA", "claseB", "coctel", "sidra", "txakoli", "comida",
  "pista", "sonido", "ambiente", "informacion", "reserva", "calidadPrecio",
  "hHabitacion", "hLimpieza", "hPersonal", "hParking", "hDesayuno", "hPension", "hMismoTecho",
  "xLlegada", "xParking", "xInformacion", "xParte"
];

function limpiar(p) {
  const out = {};
  for (const k of TEXTO) if (typeof p[k] === "string" && p[k].trim()) out[k] = p[k].trim().slice(0, 1500);
  for (const k of SI_NO) out[k] = p[k] === true;
  for (const k of NUMERO) {
    const n = Number(p[k]);
    if (p[k] !== null && p[k] !== undefined && Number.isFinite(n) && n >= 0 && n <= 10) out[k] = n;
  }
  if (!out.consentimiento) delete out.email;
  return out;
}

$w.onReady(function () {
  const lang = String(wixLocation.query.lang || "").toLowerCase();
  if (["es", "eu", "en", "fr", "de"].includes(lang)) {
    $w("#encuesta").src = "https://joteiza003.github.io/baztango-encuesta/wix/bloque-html.html?lang=" + lang;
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
