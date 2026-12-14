import { correoHtml } from '../../../lib/correo';
import { URL_SITIO } from '../../../lib/sitio';
import { pedido } from '../../../lib/vista-previa';

export async function GET(solicitud: Request) {
  const datos = await pedido(solicitud);
  if (!datos) return new Response('No existe', { status: 404 });
  const { edicion, idioma, descargar } = datos;
  // Al descargar, las imágenes y enlaces llevan la dirección pública.
  return new Response(correoHtml(edicion, idioma, descargar ? URL_SITIO : ''), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      ...(descargar && { 'content-disposition': `attachment; filename="correo-${edicion.number}-${idioma}.html"` }),
    },
  });
}
