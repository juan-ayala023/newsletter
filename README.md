# TCS Newsletter 3.0

Sitio del newsletter semanal de The Columbus School (propuesta MF-2026-1118).

```bash
npm install
npm run dev     # http://127.0.0.1:4100
npm run build
npm start
```

## Páginas

| Ruta | Qué es |
|---|---|
| `/es/` · `/en/` | Última edición |
| `/es/issues/` | Archivo y buscador |
| `/es/issues/82/` | Una edición |
| `/es/issues/82/<historia>/` | Una historia |
| `/es/sections/<sección>/` | Todo lo de una sección |
| `/vista-previa/correo/` | Correo de la edición (`?edicion=81&idioma=en`; `&descargar=1` para el archivo) |
| `/vista-previa/whatsapp/` | Texto para WhatsApp |

## Panel

En `/panel/`. Antes, crear el usuario (la clave sale una sola vez):

```
npm run usuario -- correo "Nombre Apellido" aprobador
```

- **Edita**: crea y modifica ediciones y las envía a revisión.
- **Aprueba**: además aprueba, programa la hora (de Medellín) y corrige lo publicado.
- Se publica solo al llegar la hora; no hay tareas programadas.
- Las fotos (JPG, PNG, WebP o HEIC de iPhone) se convierten a JPG de máximo 2000 px en el navegador antes de subirse; así no se necesita nada extra en el servidor y se borra la ubicación de la foto. Los videos van por Vimeo.
- Avisos sin bloqueo al revisar: más de 3 historias en una sección, o historias sin foto ni video.
- Con sesión abierta, las páginas y el correo muestran también los borradores.

## Datos

Mientras no estén las tablas en SQL Server, todo se guarda en `datos/` (fuera de git):
ediciones, usuarios, sesiones, votos y fotos. La primera vez se parte de `datos-semilla/`.
Las ediciones 80 y 81 son de muestra y se quitan antes de publicar.

## Importación desde la plantilla

`src/lib/watson/` lee las tablas de la plantilla de insumos y arma un borrador con avisos.
Todavía no se conecta a Google; se puede probar con un .docx (queda en borrador y no duplica):

```
npm test
npm run revisar  -- "ruta/al/documento.docx"
npm run importar -- "ruta/al/documento.docx"
```
