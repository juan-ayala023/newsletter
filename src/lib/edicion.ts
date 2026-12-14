// Datos de las ediciones. Hoy salen de datos-semilla; cuando estén las tablas en
// SQL Server solo cambia este archivo (por eso las funciones ya son asíncronas).
import semilla80 from '../../datos-semilla/edicion-080.json';
import semilla81 from '../../datos-semilla/edicion-081.json';
import semilla82 from '../../datos-semilla/edicion-082.json';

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

const todas: Edicion[] = ([semilla80, semilla81, semilla82] as unknown as Edicion[])
  .map((edicion) => ({ ...edicion, stories: [...edicion.stories].sort((a, b) => a.n - b.n) }))
  .sort((a, b) => b.number - a.number);

/** De la más reciente a la más antigua. */
export async function listarEdiciones() {
  return todas;
}

/** La de número más alto que no sea de muestra. */
export async function ultimaEdicion() {
  return todas.find((edicion) => !edicion.demo) ?? todas[0];
}

export async function buscarEdicion(numero: number) {
  return todas.find((edicion) => edicion.number === numero);
}

const referencias = () => todas.flatMap((edicion) => edicion.stories.map((noticia) => ({ edicion, noticia })));

export async function noticiasDeSeccion(seccion: string): Promise<Referencia[]> {
  return referencias().filter(({ noticia }) => noticia.section === seccion);
}

// Para buscar sin importar tildes ni mayúsculas.
const simplificar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export async function buscarNoticias(idioma: Idioma, consulta: string, seccion: string): Promise<Referencia[]> {
  const palabras = simplificar(consulta).split(/\s+/).filter(Boolean);
  return referencias().filter(({ noticia }) => {
    if (seccion && noticia.section !== seccion) return false;
    const texto = simplificar(`${noticia.title[idioma]} ${noticia.excerpt[idioma]} ${noticia.body?.[idioma] ?? ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
}

export const noticiasDe = (edicion: Edicion, bloque: string) => edicion.stories.filter((noticia) => noticia.block === bloque);

export const rutaEdicion = (idioma: Idioma, numero: number) => `/${idioma}/issues/${numero}/`;
export const rutaNoticia = (idioma: Idioma, numero: number, slug: string) => `/${idioma}/issues/${numero}/${slug}/`;
export const rutaSeccion = (idioma: Idioma, seccion: string) => `/${idioma}/sections/${seccion}/`;
export const dosCifras = (numero: number) => String(numero).padStart(2, '0');

export function fechaLarga(fecha: string, idioma: Idioma) {
  return new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(fecha));
}
