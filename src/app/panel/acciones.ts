'use server';
// Todo lo que cambia el panel. Cada acción vuelve a comprobar la sesión y el rol.
import { redirect } from 'next/navigation';
import type { Bilingue, Noticia } from '../../lib/edicion';
import { cambiarEdicion, guardarEdicionNueva, leerEdiciones, type EdicionGuardada, type Usuario } from '../../lib/panel/almacen';
import { guardarFoto } from '../../lib/panel/fotos';
import { alEditar, desdeBogota, edicionVacia, importarBorrador, pendientes, reordenar, slugLibre } from '../../lib/panel/reglas';
import { exigirUsuario, ingresar, salir } from '../../lib/panel/sesion';
import { nombresSeccion } from '../../lib/textos';
import { tablasDeDocx } from '../../lib/watson/docx';
import { crearSlug, leerPlantilla } from '../../lib/watson/plantilla';

const BLOQUES = ['lead', 'watch', 'around', 'community'];

// Los topes son los mismos de las columnas en SQL Server.
const texto = (f: FormData, nombre: string, maximo: number) =>
  String(f.get(nombre) ?? '').replace(/\r\n/g, '\n').trim().slice(0, maximo);
const par = (f: FormData, nombre: string, maximo: number): Bilingue =>
  ({ es: texto(f, `${nombre}_es`, maximo), en: texto(f, `${nombre}_en`, maximo) });
const seccionDe = (f: FormData) => {
  const seccion = texto(f, 'seccion', 40);
  if (!(seccion in nombresSeccion)) throw new Error('Elige una sección.');
  return seccion;
};
const bloqueDe = (f: FormData) => {
  const bloque = texto(f, 'bloque', 20);
  if (!BLOQUES.includes(bloque)) throw new Error('Elige un bloque.');
  return bloque;
};
const enlaceDe = (f: FormData, nombre: string) => {
  const enlace = texto(f, nombre, 500);
  if (enlace && !/^https?:\/\//i.test(enlace)) throw new Error('Los enlaces deben empezar por https:// o http://');
  return enlace;
};
const numeroDe = (f: FormData) => Number(f.get('numero'));
const rutaDe = (numero: number) => `/panel/ediciones/${numero}/`;

// Hace el cambio y vuelve a la página con el resultado.
async function intentar(volver: string, ok: string, tarea: (usuario: Usuario) => Promise<string | void>) {
  const usuario = await exigirUsuario();
  let destino = volver;
  let mensaje: string;
  try {
    destino = (await tarea(usuario)) || volver;
    mensaje = `ok=${encodeURIComponent(ok)}`;
  } catch (error) {
    destino = volver;
    mensaje = `error=${encodeURIComponent((error as Error).message)}`;
  }
  redirect(`${destino}?${mensaje}`);
}

const editar = (numero: number, usuario: Usuario, cambio: (edicion: EdicionGuardada) => void) =>
  cambiarEdicion(numero, (edicion) => {
    alEditar(edicion, usuario.role);
    cambio(edicion);
  });

export async function entrar(f: FormData) {
  const error = await ingresar(String(f.get('correo') ?? ''), String(f.get('clave') ?? ''));
  redirect(error ? `/panel/ingresar/?error=${encodeURIComponent(error)}` : '/panel/');
}

export async function cerrarSesion() {
  await salir();
  redirect('/panel/ingresar/');
}

export async function crearEdicion(f: FormData) {
  await intentar('/panel/', 'Edición creada.', async () => {
    const numero = numeroDe(f);
    const fecha = texto(f, 'fecha', 10);
    if (!Number.isInteger(numero) || numero < 1 || numero > 9999) throw new Error('Número de edición no válido.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Falta la fecha.');
    await leerEdiciones();
    await guardarEdicionNueva(edicionVacia(numero, fecha));
    return rutaDe(numero);
  });
}

export async function guardarPortada(f: FormData) {
  const numero = numeroDe(f);
  await intentar(rutaDe(numero), 'Portada guardada.', (usuario) => editar(numero, usuario, (e) => {
    const fecha = texto(f, 'fecha', 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Falta la fecha.');
    e.date = fecha;
    e.tagline = par(f, 'frase', 300);
    e.brief = [0, 1, 2]
      .map((i) => ({ target: texto(f, `breve${i}_destino`, 200), text: par(f, `breve${i}`, 500) }))
      .filter((p) => p.text.es || p.text.en);
  }));
}

export async function crearHistoria(f: FormData) {
  const numero = numeroDe(f);
  await intentar(rutaDe(numero), 'Historia creada. Completa los textos.', async (usuario) => {
    let slug = '';
    await editar(numero, usuario, (e) => {
      const title = par(f, 'titulo', 300);
      if (!title.es && !title.en) throw new Error('Escribe el título en al menos un idioma.');
      slug = slugLibre(e, crearSlug(title.en || title.es));
      e.stories.push({
        n: 0, slug, section: seccionDe(f), block: bloqueDe(f), title,
        excerpt: { es: '', en: '' }, media: { type: 'photo', label: { es: '', en: '' } },
      });
      reordenar(e);
    });
    return `${rutaDe(numero)}historias/${slug}/`;
  });
}

export async function guardarHistoria(f: FormData) {
  const numero = numeroDe(f);
  const slug = texto(f, 'slug', 200);
  await intentar(`${rutaDe(numero)}historias/${slug}/`, 'Historia guardada.', async (usuario) => {
    const archivo = f.get('foto');
    const foto = archivo instanceof File && archivo.size > 0 ? await guardarFoto(archivo) : null;
    const video = texto(f, 'vimeo', 200);
    const vimeoId = video.match(/(?:vimeo\.com\/(?:video\/)?|^)(\d{6,})/)?.[1];
    if (video && !vimeoId) throw new Error('El video debe ser un enlace de Vimeo o su número.');

    await editar(numero, usuario, (e) => {
      const posicion = e.stories.findIndex((n) => n.slug === slug);
      if (posicion < 0) throw new Error('La historia ya no existe.');
      const antes = e.stories[posicion];
      const image = foto ?? (f.get('quitar_foto') ? undefined : antes.media.image);
      const body = par(f, 'texto', 30000);
      const author = texto(f, 'autor', 150);
      const url = enlaceDe(f, 'boton_url');
      const noticia: Noticia = {
        ...antes,
        section: seccionDe(f), block: bloqueDe(f),
        title: par(f, 'titulo', 300), excerpt: par(f, 'resumen', 1000),
        media: {
          type: vimeoId ? 'video' : 'photo', label: par(f, 'pie', 300),
          ...(image && { image }), ...(vimeoId && { vimeoId }),
        },
        body: body.es || body.en ? body : undefined,
        author: author || undefined,
        button: url ? { url, text: par(f, 'boton', 100) } : undefined,
      };
      e.stories[posicion] = noticia;
    });
  });
}

// Lee la plantilla de Word aprobada y deja las historias en la edición, sin fotos y sin publicar.
export async function importarWord(f: FormData) {
  const numero = numeroDe(f);
  await exigirUsuario();
  let mensaje: string;
  try {
    const archivo = f.get('documento');
    if (!(archivo instanceof File) || archivo.size === 0) throw new Error('Elige un documento de Word (.docx).');
    if (archivo.size > 5 * 1024 * 1024) throw new Error('El documento pesa más de 5 MB.');
    const borrador = leerPlantilla(tablasDeDocx(Buffer.from(await archivo.arrayBuffer())));
    if (borrador.numero !== null && borrador.numero !== numero)
      throw new Error(`El documento es de la edición ${borrador.numero}, no de la ${numero}.`);
    let nuevas = 0;
    await cambiarEdicion(numero, (edicion) => {
      if (edicion.status === 'aprobada') throw new Error('Devuelve la edición a borrador antes de importar.');
      nuevas = importarBorrador(edicion, borrador);
    });
    const avisos = borrador.avisos.length ? ` Avisos: ${borrador.avisos.join(' ')}`.slice(0, 700) : '';
    mensaje = `ok=${encodeURIComponent(`Se importaron ${nuevas} historias nuevas, en borrador. Las fotos y videos se agregan a mano.${avisos}`)}`;
  } catch (error) {
    mensaje = `error=${encodeURIComponent((error as Error).message)}`;
  }
  redirect(`${rutaDe(numero)}?${mensaje}`);
}

export async function moverHistoria(f: FormData) {
  const numero = numeroDe(f);
  await intentar(rutaDe(numero), 'Orden actualizado.', (usuario) => editar(numero, usuario, (e) => {
    const i = e.stories.findIndex((n) => n.slug === f.get('slug'));
    const j = i + (f.get('direccion') === 'subir' ? -1 : 1);
    if (i < 0 || j < 0 || j >= e.stories.length) return;
    [e.stories[i], e.stories[j]] = [e.stories[j], e.stories[i]];
    reordenar(e);
  }));
}

export async function quitarHistoria(f: FormData) {
  const numero = numeroDe(f);
  await intentar(rutaDe(numero), 'Historia eliminada.', (usuario) => editar(numero, usuario, (e) => {
    const slug = f.get('slug');
    e.stories = e.stories.filter((n) => n.slug !== slug);
    for (const punto of e.brief) if (punto.target === slug) punto.target = '';
    reordenar(e);
  }));
}

export async function guardarEvento(f: FormData) {
  const numero = numeroDe(f);
  await intentar(rutaDe(numero), 'Evento guardado.', (usuario) => editar(numero, usuario, (e) => {
    if (f.get('quitar')) { delete e.event; return; }
    const cuando = desdeBogota(texto(f, 'fecha_evento', 16));
    const title = par(f, 'titulo', 300);
    if (!cuando || !title.es || !title.en) throw new Error('El evento necesita fecha y título en los dos idiomas.');
    e.event = {
      n: 0, section: seccionDe(f), date: cuando, title,
      kicker: par(f, 'antetitulo', 150), time: par(f, 'cuando', 150), text: par(f, 'texto', 1000),
      challengeTitle: par(f, 'reto_titulo', 200), challengeText: par(f, 'reto_texto', 1000),
      cta: par(f, 'boton', 100), url: enlaceDe(f, 'boton_url'), signoff: par(f, 'despedida', 200),
    };
  }));
}

export async function cambiarEstado(f: FormData) {
  const numero = numeroDe(f);
  const accion = String(f.get('accion'));
  const ok = accion === 'aprobar' ? 'Edición aprobada.' : accion === 'revision' ? 'Enviada a revisión.' : 'Volvió a borrador.';
  await intentar(rutaDe(numero), ok, async (usuario) => {
    await cambiarEdicion(numero, (e) => {
      // Aprobar, o tocar algo ya aprobado, es solo de quien aprueba.
      if ((accion === 'aprobar' || e.status === 'aprobada') && usuario.role !== 'aprobador')
        throw new Error('Solo quien aprueba puede hacer eso.');
      if (accion === 'aprobar') {
        const faltan = pendientes(e);
        if (faltan.length) throw new Error(faltan.join(' '));
        const publicar = desdeBogota(texto(f, 'publicar_en', 16));
        if (!publicar) throw new Error('Elige el día y la hora de publicación.');
        Object.assign(e, { status: 'aprobada', publishAt: publicar, approvedBy: usuario.name, approvedAt: new Date().toISOString() });
      } else {
        e.status = accion === 'revision' ? 'en_revision' : 'borrador';
        e.publishAt = null;
        delete e.approvedBy;
        delete e.approvedAt;
      }
    });
  });
}
