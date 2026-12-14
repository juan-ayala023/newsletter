# TCS Newsletter 3.0

Sitio del newsletter semanal de The Columbus School (propuesta MF-2026-1118).

```bash
npm install
npm run dev     # http://127.0.0.1:4100
npm run build
npm start
```

Estado: solo está la portada de la edición 82, leída de `datos-semilla/`.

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

Las vistas previas solo abren con `VISTA_PREVIA=true` (ver `.env.ejemplo`). En el
servidor se dejan apagadas hasta que exista el panel con clave.

Los datos salen de `datos-semilla/`. Las ediciones 80 y 81 son de muestra y se quitan antes de publicar.

## Importación desde la plantilla

`src/lib/watson/` lee las tablas de la plantilla de insumos y arma un borrador con avisos.
Todavía no se conecta a Google ni guarda nada.

```
npm test
npm run revisar -- "ruta/al/documento.docx"
```
