// Lo que ve el público: solo las ediciones publicadas. El guardado está en panel/almacen.ts.
import { leerEdiciones } from './panel/almacen';
import { publicada } from './panel/reglas';

export type Idioma = 'es' | 'en';
export type Bilingue = Record<Idioma, string>;

export type Medio = { type: string; label: Bilingue; image?: string; vimeoId?: string };

// Las claves del JSON siguen en inglés; el modelo de la base las reemplaza.
export type Noticia = {
  n: number;
  slug: string;
  section: string;
  block: string;
  title: Bilingue;
  excerpt: Bilingue;
  body?: Bilingue;
  media: Medio;
  legacyUrl?: string;
  author?: string;
  button?: { text: Bilingue; url: string };
  origin?: string; // tabla del documento de donde se importó
};

export type Evento = {
  n: number;
  section: string;
  date: string;
  kicker: Bilingue; time: Bilingue; title: Bilingue; text: Bilingue;
  challengeTitle: Bilingue; challengeText: Bilingue;
  cta: Bilingue; url: string; signoff: Bilingue;
};

export type Edicion = {
  number: number;
  date: string;
  demo: boolean;
  tagline: Bilingue;
  brief: { target: string; text: Bilingue }[];
  stories: Noticia[];
  event?: Evento;
};

export type Referencia = { edicion: Edicion; noticia: Noticia };

const ordenar = <T extends Edicion>(edicion: T) => ({ ...edicion, stories: [...edicion.stories].sort((a, b) => a.n - b.n) });

/** De la más reciente a la más antigua. */
export async function listarEdiciones() {
  return (await leerEdiciones()).filter((edicion) => publicada(edicion)).map(ordenar).sort((a, b) => b.number - a.number);
}

/** La de número más alto que no sea de muestra. */
export async function ultimaEdicion() {
  const todas = await listarEdiciones();
  return todas.find((edicion) => !edicion.demo) ?? todas[0];
}

export async function buscarEdicion(numero: number) {
  return (await listarEdiciones()).find((edicion) => edicion.number === numero);
}

/** Incluye borradores: solo para quien tiene sesión en el panel. */
export async function cualquierEdicion(numero: number) {
  const edicion = (await leerEdiciones()).find((e) => e.number === numero);
  return edicion && ordenar(edicion);
}

const referencias = async () => (await listarEdiciones()).flatMap((edicion) => edicion.stories.map((noticia) => ({ edicion, noticia })));

export async function noticiasDeSeccion(seccion: string): Promise<Referencia[]> {
  return (await referencias()).filter(({ noticia }) => noticia.section === seccion);
}

// Para buscar sin importar tildes ni mayúsculas.
const simplificar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export async function buscarNoticias(idioma: Idioma, consulta: string, seccion: string): Promise<Referencia[]> {
  const palabras = simplificar(consulta).split(/\s+/).filter(Boolean);
  return (await referencias()).filter(({ noticia }) => {
    if (seccion && noticia.section !== seccion) return false;
    const texto = simplificar(`${noticia.title[idioma]} ${noticia.excerpt[idioma]} ${noticia.body?.[idioma] ?? ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
}

// ASOPAF siempre va de última dentro de su bloque (el orden relativo del resto se mantiene).
export const noticiasDe = (edicion: Edicion, bloque: string) => {
  const lista = edicion.stories.filter((noticia) => noticia.block === bloque);
  return [...lista.filter((n) => n.section !== 'asopaf'), ...lista.filter((n) => n.section === 'asopaf')];
};

export const rutaEdicion = (idioma: Idioma, numero: number) => `/${idioma}/issues/${numero}/`;
export const rutaNoticia = (idioma: Idioma, numero: number, slug: string) => `/${idioma}/issues/${numero}/${slug}/`;
export const rutaSeccion = (idioma: Idioma, seccion: string) => `/${idioma}/sections/${seccion}/`;
export const dosCifras = (numero: number) => String(numero).padStart(2, '0');

export function fechaLarga(fecha: string, idioma: Idioma) {
  return new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(fecha));
}
