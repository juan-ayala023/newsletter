import { URL_SITIO } from '../../../lib/sitio';
import { pedido } from '../../../lib/vista-previa';
import { textoWhatsapp } from '../../../lib/whatsapp';

export async function GET(solicitud: Request) {
  const datos = await pedido(solicitud);
  if (!datos) return new Response('No existe', { status: 404 });
  return new Response(textoWhatsapp(datos.edicion, datos.idioma, URL_SITIO), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
