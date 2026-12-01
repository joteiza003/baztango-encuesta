// Código de la página de la encuesta en Wix (Velo), versión a pantalla completa (wix/bz-encuesta.js).
// Requisitos: el Custom Element tiene el ID #encuestaFull y existe la colección CMS "EncuestaBaztango20"
// con permiso "Cualquiera puede añadir contenido" (formulario).
import wixData from "wix-data";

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
  const encuesta = $w("#encuestaFull");
  const responder = (id, ok) => encuesta.setAttribute("ack", JSON.stringify({ type: "bz-ack", id, ok }));

  encuesta.on("bz-submit", async (event) => {
    const d = event.detail;
    if (!d || d.type !== "bz-submit" || !d.payload) return;
    try {
      await wixData.insert(COLECCION, limpiar(d.payload));
      responder(d.id, true);
    } catch (err) {
      console.error("Encuesta Baztango:", err);
      responder(d.id, false);
    }
  });
});
