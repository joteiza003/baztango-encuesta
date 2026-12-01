## Encuesta personalizada por reserva (1 de diciembre de 2026)

La nueva versión vive en [`personalizada/`](personalizada/) y requiere un enlace completo con `lang` y `p`. El código raíz se conserva para la transición. Consulta **[la guía de producción de Wix](wix/PRODUCCION.md)** para actualizar la colección y el componente de la página. Solo la versión personalizada elimina N/A y sustituye las comidas y cenas por una valoración conjunta. El aviso es de confidencialidad, y el correo final es voluntario para avisar de la apertura de reservas de la siguiente edición.

---

# Baztango 20 · Cuestionario de satisfacción

Encuesta posterior al festival **Baztango 20** (26–29 noviembre 2026, Hotel Luze El Toro, Berrioplano), con la estética de la landing (`joteiza003/baztango-landing`) y en 5 idiomas (ES / EU / EN / FR / DE).

- **Web:** https://joteiza003.github.io/baztango-encuesta/ (GitHub Pages, rama `main`, carpeta raíz)
- **Dónde se ve:** dentro de una página de Wix, en un bloque HTML
- **Dónde se guardan las respuestas:** colección CMS de Wix `EncuestaBaztango20`

## Recorrido

1. Bienvenida
2. Tu Baztango: pack (obligatorio) y ediciones vividas
3. Milongas y DJs: milongas hasta el amanecer (jue, vie, sáb) y de tarde (bienvenida, vespertina, atardecer)
4. Clases y encuentros: clases de Bakartxo, momentos de encuentro, pista y organización, y recomendación 0–10
5. Según el pack:
   - **Estado Puro + Hotel** → estancia, comida, todo bajo el mismo techo, si repetiría y nota para el hotel
   - **Resto** → llegada, parking, información para no alojados y sentirse parte del encuentro
6. Hacia Baztango 21: ritmo, momento favorito, mejoras, sugerencias, si volverá y email opcional con consentimiento

Idioma: `?lang=eu|en|fr|de` en la URL, o el selector de la cabecera. Por defecto, el del navegador.

## Cómo llegan las respuestas a Wix

```
encuesta (GitHub Pages) ──postMessage──▶ bloque HTML de Wix (puente) ──▶ código de página Velo ──▶ CMS
                         ◀──── confirmación (bz-ack) ─────────────────────
```

La encuesta solo muestra "Gracias" cuando Wix confirma que la respuesta se ha guardado.

## Montaje en Wix

1. **Activar el modo desarrollador** del sitio (Dev Mode / Velo).
2. **Crear la colección CMS** `EncuestaBaztango20`. Permisos: *Formulario* (cualquiera puede añadir; solo administradores leen).
   Campos (el ID de campo exactamente así):

   | Tipo | Campos |
   |---|---|
   | Texto | `idioma`, `pack`, `ediciones`, `tanda`, `repetirHotel`, `notaHotel`, `ritmo`, `momento`, `mejoras`, `sugerencias`, `volver`, `email` |
   | Texto (preferencias) | `tomoClases`, `clasesNiveles`, `prefVespertina`, `prefCubano`, `formatoClases`, `djsRepetir`, `djPropuesto1`, `djPropuesto2`, `djPropuesto3`, `sugCoctel`, `sugTxakoli`, `sugComida`, `sugDesayuno`, `sugPension` |
| Booleano | `alojadoHotel`, `consentimiento` |
   | Número | `nps`, `mJue`, `mVie`, `mSab`, `mBienvenida`, `mVespertina`, `mAtardecer`, `claseA`, `claseB`, `coctel`, `sidra`, `txakoli`, `comida`, `pista`, `sonido`, `ambiente`, `informacion`, `reserva`, `calidadPrecio`, `hHabitacion`, `hLimpieza`, `hPersonal`, `hParking`, `hDesayuno`, `hPension`, `hMismoTecho`, `xLlegada`, `xParking`, `xInformacion`, `xParte` |

   Las valoraciones van de 1 a 5 (vacío = N/A o sin responder); `nps` de 0 a 10. Las respuestas de opción se guardan siempre en castellano para poder comparar, y `idioma` indica en qué idioma se respondió.
3. **Crear la página** (p. ej. `/baztango/encuesta`), fondo `#05060a`, y añadir *Insertar código → Insertar HTML*:
   - modo **Código**, pegar `wix/bloque-html.html`
   - ID del elemento: `encuesta`
   - ancho completo; alto ~1100 px en escritorio (la encuesta hace scroll dentro del bloque)
4. **Pegar el código de página** `wix/pagina-encuesta.js` en el panel de código de esa página.
5. Publicar y hacer una respuesta de prueba; comprobar que aparece en el CMS y borrarla.

## Opción a pantalla completa (sin margen ni doble barra)

El bloque HTML tiene altura fija. Como alternativa, un Custom Element ocupa toda la ventana y hace de puente:

1. En el código del sitio, crear `public/custom-elements/bz-encuesta.js` con el contenido de `wix/bz-encuesta.js`.
2. En la página, añadir un *Custom Element*: origen = ese archivo, nombre de etiqueta `bz-encuesta`, ID `encuestaFull`. Visible también en móvil.
3. Sustituir el código de la página por `wix/pagina-encuesta-completa.js` y eliminar el bloque HTML.

## Pendiente


## Página de privacidad en Wix (joseba-bakartxo.com/privacidad)

La política vive en `privacidad.html` (GitHub Pages) y se muestra a pantalla completa en Wix con un Custom Element, sin código de página:

1. Código del sitio → `public/custom-elements/bz-privacidad.js` con el contenido de `wix/bz-privacidad.js`.
2. Página `/privacidad`: añadir *Custom Element* → origen: ese archivo, etiqueta `bz-privacidad`. Visible en móvil.
3. Publicar. La encuesta enlaza a `https://www.joseba-bakartxo.com/privacidad?lang=<idioma>` y el elemento pasa ese idioma a la política (ES/EU/EN/FR/DE).
