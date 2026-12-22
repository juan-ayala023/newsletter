// Guarda un voto de la encuesta. Sin datos personales.
import { buscarEdicion, type Idioma } from '../../../lib/edicion';
import { agregarVoto } from '../../../lib/panel/almacen';

const MAXIMO_POR_HORA = 60; // por dirección; en el colegio muchos comparten la misma
const recientes = new Map<string, { veces: number; desde: number }>();

export async function POST(solicitud: Request) {
  // Detrás del borde y de nginx, x-real-ip es la de ellos; la del visitante viene en x-forwarded-for.
  const direccion = solicitud.headers.get('cf-connecting-ip') ?? solicitud.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? solicitud.headers.get('x-real-ip') ?? 'local';
  const ahora = Date.now();
  if (recientes.size > 5000) recientes.clear();
  const previo = recientes.get(direccion);
  const cuenta = previo && ahora - previo.desde < 3600_000 ? previo : { veces: 0, desde: ahora };
  if (++cuenta.veces > MAXIMO_POR_HORA) return new Response(null, { status: 429 });
  recientes.set(direccion, cuenta);

  const cuerpo = await solicitud.text();
  if (cuerpo.length > 300) return new Response(null, { status: 413 });
  let datos;
  try { datos = JSON.parse(cuerpo); } catch { return new Response(null, { status: 400 }); }

  const { edicion, seccion, valor, idioma } = datos ?? {};
  const publicada = await buscarEdicion(Number(edicion));
  if (!publicada || !publicada.stories.some((n) => n.section === seccion) || ![1, 2, 3].includes(valor) || !['es', 'en'].includes(idioma))
    return new Response(null, { status: 400 });

  await agregarVoto({ edition: publicada.number, section: seccion, value: valor, lang: idioma as Idioma, at: new Date().toISOString() });
  return new Response(null, { status: 204 });
}
