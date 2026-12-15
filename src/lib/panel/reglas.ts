// Reglas de publicación, aprobación e importación. Sin archivos ni Next: se prueban solas.
import type { Edicion, Noticia } from '../edicion';
import { nombresSeccion } from '../textos.ts';
import type { Borrador } from '../watson/plantilla';
import type { EdicionGuardada, Rol } from './almacen';

/** Sin tareas programadas: se ve si está aprobada y ya llegó la hora. */
export const publicada = (e: EdicionGuardada, ahora = Date.now()) =>
  e.status === 'aprobada' && e.publishAt !== null && Date.parse(e.publishAt) <= ahora;

export function situacion(e: EdicionGuardada, ahora = Date.now()) {
  if (publicada(e, ahora)) return 'Publicada';
  if (e.status === 'aprobada') return 'Programada';
  return e.status === 'en_revision' ? 'En revisión' : 'Borrador';
}

/**
 * Antes de guardar un cambio de contenido. Lo ya publicado solo lo toca quien
 * aprueba; si alguien sin ese rol cambia algo programado, vuelve a revisión.
 */
export function alEditar(e: EdicionGuardada, rol: Rol, ahora = Date.now()) {
  if (rol === 'aprobador') return;
  if (publicada(e, ahora)) throw new Error('Esta edición ya está publicada: solo quien aprueba puede corregirla.');
  if (e.status === 'aprobada') {
    e.status = 'en_revision';
    e.publishAt = null;
    delete e.approvedBy;
    delete e.approvedAt;
  }
}

/** Lo que impide aprobar. */
export function pendientes(e: Edicion) {
  const faltan: string[] = [];
  if (!e.date) faltan.push('Falta la fecha de la edición.');
  if (e.stories.length === 0) faltan.push('La edición no tiene historias.');
  if (e.stories.filter((n) => n.block === 'lead').length > 1)
    faltan.push('Hay más de una historia en «Principal»: en la portada solo se ve una.');
  for (const n of e.stories) {
    const nombre = n.title.es || n.title.en || n.slug;
    if (!n.title.es || !n.title.en) faltan.push(`«${nombre}»: falta el título en un idioma.`);
    if (!n.excerpt.es || !n.excerpt.en) faltan.push(`«${nombre}»: falta el resumen en un idioma.`);
  }
  if (e.brief.some((p) => !p.text.es || !p.text.en)) faltan.push('Un punto de «En breve» está en un solo idioma.');
  return faltan;
}

/** Cosas a revisar que no impiden aprobar. */
export function avisos(e: Edicion) {
  const lista: string[] = [];
  const porSeccion = new Map<string, number>();
  for (const n of e.stories) porSeccion.set(n.section, (porSeccion.get(n.section) ?? 0) + 1);
  for (const [seccion, total] of porSeccion)
    if (total > 3) lista.push(`La sección «${nombresSeccion[seccion]?.es ?? seccion}» tiene ${total} historias; la plantilla pide máximo 3.`);
  for (const n of e.stories)
    if (!n.media.image && !n.media.vimeoId) lista.push(`«${n.title.es || n.title.en}» no tiene foto ni video.`);
  return lista;
}

export const horaBogota = (iso: string) => new Date(Date.parse(iso) - 5 * 3600_000).toISOString().slice(0, 16);
/** De lo que entrega un campo de fecha y hora (hora de Medellín) a UTC. */
export function desdeBogota(valor: string): string | null {
  const t = Date.parse(`${valor}:00-05:00`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

export const edicionVacia = (numero: number, fecha: string): EdicionGuardada => ({
  number: numero, date: fecha, demo: false, tagline: { es: '', en: '' }, brief: [], stories: [],
  status: 'borrador', publishAt: null,
});

export function slugLibre(e: Edicion, base: string) {
  let slug = base || 'historia';
  for (let i = 2; e.stories.some((n) => n.slug === slug); i++) slug = `${base || 'historia'}-${i}`;
  return slug;
}

export function reordenar(e: Edicion) {
  e.stories.forEach((noticia, i) => { noticia.n = i + 1; });
}

/**
 * Pasa a la edición lo que Watson leyó. No pisa lo que ya se haya editado: las
 * historias que ya se importaron (mismo origen) se dejan como están.
 */
export function importarBorrador(e: EdicionGuardada, borrador: Borrador) {
  if (e.status === 'aprobada') throw new Error('No se importa sobre una edición aprobada.');
  if (!e.tagline.es && !e.tagline.en) e.tagline = borrador.frase;
  if (e.brief.length === 0) e.brief = borrador.breves.map((text) => ({ target: '', text }));
  let nuevas = 0;
  for (const b of borrador.noticias) {
    if (e.stories.some((n) => n.origin === b.origen)) continue;
    const video = b.videos[0];
    const noticia: Noticia = {
      n: 0, slug: slugLibre(e, b.slug), section: b.seccion, block: b.bloque, origin: b.origen,
      title: b.titulo, excerpt: b.resumen,
      media: { type: video ? 'video' : 'photo', label: b.pie, ...(video && { vimeoId: video }) },
      ...((b.texto.es || b.texto.en) && { body: b.texto }),
      ...(b.autor && { author: b.autor }),
      ...(b.enlace && { button: { text: b.boton, url: b.enlace } }),
    };
    e.stories.push(noticia);
    nuevas++;
  }
  reordenar(e);
  return nuevas;
}
