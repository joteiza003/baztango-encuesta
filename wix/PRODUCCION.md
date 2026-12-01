# Encuesta personalizada de Baztango 20 — puesta en producción

Fecha: 1 de diciembre de 2026.

La web personalizada está publicada en https://joteiza003.github.io/baztango-encuesta/personalizada/.
El enlace que se envía al cliente sigue siendo https://joseba-bakartxo.com/encuesta-satisfaccion.
Falta aplicar y publicar la integración en el editor de Wix y verificar allí un envío de prueba.

## 1. Añadir tres campos en Wix

Abre el editor del sitio, entra en CMS y abre **EncuestaBaztango20**. En gestionar campos, añade estos tres campos con el ID exacto indicado; todos son de tipo **Texto**:

| Nombre visible sugerido | ID del campo | Tipo |
|---|---|---|
| Código de entrada | `clientId` | Texto |
| Versión de encuesta | `surveyVersion` | Texto |
| Perfil de reserva | `surveyProfile` | Texto |

Conserva los campos y las respuestas anteriores. `hPension` se reutiliza para la valoración única de comidas y cenas, incluida la comida del domingo. `comida` queda para el histórico. `hDesayuno` sigue siendo independiente.
Comprueba los permisos: visitantes pueden añadir; lectura, actualización y borrado restringidos a administradores. Comprueba los campos también en la colección Live, si utilizas entornos Sandbox/Live.

## 2. Sustituir el archivo del componente

Actualización del 1 de diciembre por la noche: sustituye tanto el componente como el código de página de los pasos 2 y 3. La página entrega ahora `lang` y `p` mediante el atributo `survey-context`, evitando depender de la dirección interna del componente de Wix. El formulario muestra NPS completo en dos filas en móvil y solo las valoraciones de las clases, sin preguntas de formato, niveles o temas. Los enlaces de los correos siguen siendo válidos.

En Velo / código del sitio abre **public/custom-elements/bz-encuesta.js**. Sustituye todo su contenido por el archivo local **integrations/encuesta_web/wix/bz-encuesta.js** de este proyecto.

También puedes copiarlo desde: https://github.com/joteiza003/baztango-encuesta/blob/main/wix/bz-encuesta.js (botón Raw / copiar contenido).

En la página **encuesta-satisfaccion**, el componente debe apuntar a ese archivo, tener etiqueta **bz-encuesta** e ID **encuestaFull**. Si ya está así, basta con sustituir el código. Debe estar visible en escritorio y móvil.

## 3. Sustituir el código de la página

Selecciona la página **encuesta-satisfaccion**. En el panel de código de esa página sustituye todo el contenido por **integrations/encuesta_web/wix/pagina-encuesta-completa.js**.

También disponible aquí: https://github.com/joteiza003/baztango-encuesta/blob/main/wix/pagina-encuesta-completa.js.

Guarda y pulsa **Publicar**. Comprueba sobre la web publicada, pues los Custom Elements pueden comportarse de forma distinta en Vista previa.

Si tu página aún utiliza un bloque HTML con ID `encuesta`, en lugar del Custom Element: conserva ese bloque y utiliza **wix/bloque-html.html** como contenido y **wix/pagina-encuesta.js** como código de página. Son alternativas: no combines ambos montajes.

## 4. Probar sin datos de clientes

Estos enlaces contienen reservas ficticias y permiten comprobar las ramas:

- [Sin hotel, clase A y comida](https://joseba-bakartxo.com/encuesta-satisfaccion?lang=es&p=eyJ2IjoxLCJ5IjoiMjAyNiIsImlkIjoiQlpUX1RFU1RfMSIsInAiOiJEYXJpZW56byIsImkiOlsibVZpZSJdLCJ4IjpbImNsYXNlQSIsImxWaWUiXX0)
- [Con hotel, desayunos y comidas](https://joseba-bakartxo.com/encuesta-satisfaccion?lang=fr&p=eyJ2IjoxLCJ5IjoiMjAyNiIsImlkIjoiQlpUX1RFU1RfMiIsInAiOiJFc3RhZG8gUHVybyBEb2JsZSIsImkiOlsiYnJlYWtmYXN0IiwiZFNhYiIsImhvdGVsIiwibFZpZSIsIm1TYWIiLCJtVmllIl0sIngiOltdfQ)
- [Solo milonga, sin clases ni comidas](https://joseba-bakartxo.com/encuesta-satisfaccion?lang=en&p=eyJ2IjoxLCJ5IjoiMjAyNiIsImlkIjoiQlpUX1RFU1RfMyIsInAiOiJDYW5hcm8iLCJpIjpbIm1TYWIiXSwieCI6W119)

Verifica que la portada muestra el código, pack, actividades incluidas y extras; que no aparecen clases u otras actividades ausentes; que hay una sola valoración de comidas y cenas cuando corresponda; y que el idioma coincide con el enlace.

Completa una prueba y envíala. El mensaje de gracias solo aparece después de que Wix confirme el guardado. En CMS / Live comprueba `clientId = BZT_TEST_1` (o 2/3), `surveyVersion = personalizada-v2`, `surveyProfile` con los datos del pack y valoraciones correctas, incluido un NPS de 0 si se eligió. No debe guardarse ningún nombre. Si no se escribe un email voluntario con consentimiento, no debe aparecer email. Marca esos registros como prueba en el dashboard para excluirlos de los resultados.

Una visita sin el parámetro `p` debe mostrar que falta el enlace completo y no permitir responder.

## 5. Preparar el correo y habilitar el lanzamiento

Reinicia Baztango Manager Pro para cargar el código actualizado. Ve a Comunicación → Encuesta de satisfacción / Difusiones y abre el borrador de la encuesta (campaña 2). Está configurado en modo congelado, personalización individual y enlace definitivo. Mantiene sus destinatarios y textos previos. No tiene envíos registrados.

En **Vista previa HTML** elige idioma y cliente. Comprueba saludo con nombre y primer apellido, logo, resumen de reserva y enlace con `lang` y `p`. El segundo apellido no se añade cuando están disponibles los campos de nombre y primer apellido de la ficha.

Después de verificar el guardado en Wix, marca **Integración personalizada de Wix publicada y comprobada** y guarda el borrador. El programa impide lanzarlo antes. El lanzamiento y envío siguen siendo una acción posterior que debes iniciar desde el programa.

## Cómo funciona

El enlace contiene `lang` y `p`. `p` es un JSON compacto codificado en base64url con versión, edición, código individual, pack y códigos de actividades incluidas y extras. La web lo lee y adapta portada y preguntas. No consulta la base de reservas ni recibe nombres, emails, importes o datos de salud en el enlace.

Cada persona recibe un correo, incluso si comparte buzón. Al lanzar la campaña se guarda una copia del perfil por persona; un reintento conserva el enlace y no recalcula su reserva. El enlace funciona como un enlace personal transferible; no es un sistema de autenticación ni de respuesta de un solo uso, y su contenido no está cifrado ni firmado.

Las respuestas guardan el código individual sin nombre. En el dashboard, el código queda separado de las filas y exportaciones habituales. Un administrador puede consultarlo expresamente con **Consultar código de entrada** en Comentarios o Calidad. El aviso del correo dice **confidencial**, y el email final es voluntario y solo para avisar del inicio de reservas de la próxima edición. La página de privacidad explica el uso del código.

## Verificación realizada

- 350 reservas aceptadas comprobadas: todos los perfiles se pudieron construir; longitud máxima del parámetro `p`: 328 caracteres.
- Pruebas de Python del perfil, correo, campañas y dashboard; pruebas de JavaScript de contrato, renderizado en cinco idiomas y validación de Wix.
- Web publicada y comprobada por HTTP. La prueba final de guardado desde tu dominio queda pendiente de aplicar los pasos de Wix.
