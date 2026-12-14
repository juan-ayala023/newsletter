// Vistas previas de correo y WhatsApp. Con sesión del panel se ven también los
// borradores; sin sesión, solo lo publicado y únicamente si el .env lo permite.
import { buscarEdicion, cualquierEdicion, ultimaEdicion, type Idioma } from './edicion';
import { usuarioActual } from './panel/sesion';

export async function pedido(solicitud: Request) {
  const conSesion = Boolean(await usuarioActual());
  if (!conSesion && process.env.VISTA_PREVIA !== 'true') return null;
  const parametros = new URL(solicitud.url).searchParams;
  const idioma: Idioma = parametros.get('idioma') === 'en' ? 'en' : 'es';
  const numero = parametros.get('edicion');
  const edicion = !numero ? await ultimaEdicion()
    : conSesion ? await cualquierEdicion(Number(numero)) : await buscarEdicion(Number(numero));
  return edicion ? { edicion, idioma, descargar: parametros.get('descargar') === '1' } : null;
}
