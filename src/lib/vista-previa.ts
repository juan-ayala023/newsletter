// Las vistas previas solo existen si el .env lo pide: todavía no hay panel con clave.
import { buscarEdicion, ultimaEdicion, type Idioma } from './edicion';

export async function pedido(solicitud: Request) {
  if (process.env.VISTA_PREVIA !== 'true') return null;
  const parametros = new URL(solicitud.url).searchParams;
  const idioma: Idioma = parametros.get('idioma') === 'en' ? 'en' : 'es';
  const numero = parametros.get('edicion');
  const edicion = numero ? await buscarEdicion(Number(numero)) : await ultimaEdicion();
  return edicion ? { edicion, idioma, descargar: parametros.get('descargar') === '1' } : null;
}
