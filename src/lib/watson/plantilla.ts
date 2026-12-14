// Watson, primera parte: lee las tablas de la plantilla de insumos aprobada y
// arma un borrador. No guarda ni publica nada. Lo que no entiende, lo avisa.
// Sin importaciones en tiempo de ejecución para poder probarlo solo con Node.
import type { Bilingue } from '../edicion';

/** Filas de una tabla; cada fila es [rótulo, español, inglés] o [rótulo, valor]. */
export type Tabla = string[][];

export type NoticiaBorrador = {
  origen: string;          // identifica la tabla, para no duplicar al reimportar
  seccion: string;
  bloque: 'lead' | 'watch' | 'around' | 'community';
  n: number;
  slug: string;
  titulo: Bilingue;
  resumen: Bilingue;
  texto: Bilingue;
  autor: string;
  carpetaFotos: string;
  pie: Bilingue;
  videos: string[];        // identificadores de Vimeo
  boton: Bilingue;
  enlace: string;
  destacada: boolean;
};

export type Borrador = {
  numero: number | null;
  fecha: string | null;    // AAAA-MM-DD
  frase: Bilingue;
  breves: Bilingue[];
  noticias: NoticiaBorrador[];
  avisos: string[];
};

const SECCIONES: Record<string, string> = {
  'editorial': 'editorial', 'early years': 'early-years', 'elementary school': 'elementary-school',
  'middle school': 'middle-school', 'high school': 'high-school', 'administration': 'administration',
  'columbus life': 'columbus-life', 'tcs foundation': 'tcs-foundation', 'asopaf': 'asopaf', 'alumni': 'alumni',
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const limpiar = (texto = '') => texto.replace(/\u00a0/g, ' ').trim();
const simple = (texto: string) => limpiar(texto).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export const crearSlug = (texto: string) => simple(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function leerFecha(texto: string): string | null {
  const t = simple(texto);
  let partes: [number, number, number] | null = null; // año, mes, día
  let m;
  if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) partes = [+m[1], +m[2], +m[3]];
  else if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) partes = [+m[3], +m[2], +m[1]];
  else if ((m = t.match(/(\d{1,2}) de ([a-z]+) (?:de |del )?(\d{4})/))) partes = [+m[3], MESES.indexOf(m[2]) + 1, +m[1]];
  if (!partes) return null;
  const [anio, mes, dia] = partes;
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia ? fecha.toISOString().slice(0, 10) : null;
}

// Devuelve las filas como búsqueda por el comienzo del rótulo.
function campos(tabla: Tabla) {
  const fila = (rotulo: string) => tabla.slice(1).find((f) => simple(f[0]).startsWith(simple(rotulo)));
  return {
    uno: (rotulo: string) => limpiar(fila(rotulo)?.[1]),
    dos: (rotulo: string): Bilingue => ({ es: limpiar(fila(rotulo)?.[1]), en: limpiar(fila(rotulo)?.[2]) }),
  };
}

export function leerPlantilla(tablas: Tabla[]): Borrador {
  const borrador: Borrador = { numero: null, fecha: null, frase: { es: '', en: '' }, breves: [], noticias: [], avisos: [] };
  const aviso = (texto: string) => borrador.avisos.push(texto);
  const slugs = new Set<string>();
  const vistas = new Set<string>();
  let hayEdicion = false;

  for (const tabla of tablas) {
    const rotulo = limpiar(tabla[0]?.[0]);
    if (simple(rotulo) === 'ejemplo') continue;

    if (simple(rotulo) === 'edicion') {
      hayEdicion = true;
      const c = campos(tabla);
      const numero = c.uno('numero').match(/\d+/);
      borrador.numero = numero ? Number(numero[0]) : null;
      if (borrador.numero === null) aviso('Falta el número de la edición.');
      borrador.fecha = leerFecha(c.uno('fecha'));
      if (!borrador.fecha) aviso('La fecha de publicación falta o no se entiende (ejemplo: 14 de enero de 2027).');
      borrador.frase = c.dos('frase');
      borrador.breves = [1, 2, 3].map((i) => c.dos(`en breve ${i}`)).filter((b) => b.es || b.en);
      continue;
    }

    const partes = rotulo.match(/^(.+?)\s*[·•|-]\s*(\d+)$/);
    const seccion = partes && SECCIONES[simple(partes[1])];
    if (!partes || !seccion) continue; // otra tabla del documento

    const c = campos(tabla);
    const titulo = c.dos('titulo');
    const estado = simple(c.uno('estado'));
    if (!titulo.es && !titulo.en && !estado) continue; // tabla vacía

    const nombre = `${partes[1].trim()} · ${partes[2]}`;
    if (!estado.startsWith('aprobad')) {
      aviso(`${nombre}: no se importó porque el estado no dice «Aprobado».`);
      continue;
    }
    const origen = `${seccion}-${partes[2]}`;
    if (vistas.has(origen)) { aviso(`${nombre}: la tabla está repetida; se tomó la primera.`); continue; }
    vistas.add(origen);

    const noticia: NoticiaBorrador = {
      origen, seccion, bloque: 'around', n: 0, slug: '',
      titulo, resumen: c.dos('resumen'), texto: c.dos('texto completo'),
      autor: c.uno('autor'), carpetaFotos: c.uno('carpeta'), pie: c.dos('pie de foto'),
      videos: [], boton: c.dos('texto del boton'), enlace: c.uno('enlace del boton'),
      destacada: simple(c.uno('¿destacar')).startsWith('si'),
    };

    const videos = c.uno('videos');
    noticia.videos = [...videos.matchAll(/vimeo\.com\/(?:video\/)?(\d+)/g)].map((m) => m[1]);
    if (videos && noticia.videos.length === 0) aviso(`${nombre}: no hay un enlace de Vimeo válido en «Videos».`);

    for (const [campo, valor] of [['título', titulo], ['resumen', noticia.resumen]] as const) {
      if (!valor.es) aviso(`${nombre}: falta el ${campo} en español.`);
      if (!valor.en) aviso(`${nombre}: falta el ${campo} en inglés.`);
    }
    if (Boolean(noticia.texto.es) !== Boolean(noticia.texto.en)) aviso(`${nombre}: el texto completo está en un solo idioma.`);
    if (noticia.enlace && !/^https?:\/\//i.test(noticia.enlace)) {
      aviso(`${nombre}: el enlace del botón no empieza por http y se descartó.`);
      noticia.enlace = '';
    }
    const todo = [noticia.resumen, noticia.texto].flatMap((b) => [b.es, b.en]).join(' ');
    if (/pass\s?code|contrase[ñn]a|password|c[óo]digo de acceso|clave de acceso/i.test(todo))
      aviso(`${nombre}: parece tener una clave de acceso y el sitio es público. Revisar antes de publicar.`);

    noticia.bloque = seccion === 'editorial' ? 'lead'
      : noticia.videos.length > 0 ? 'watch'
      : seccion === 'asopaf' || seccion === 'administration' ? 'community' : 'around';

    const base = crearSlug(titulo.en || titulo.es) || origen;
    noticia.slug = base;
    for (let i = 2; slugs.has(noticia.slug); i++) noticia.slug = `${base}-${i}`;
    slugs.add(noticia.slug);

    borrador.noticias.push(noticia);
  }

  borrador.noticias.forEach((noticia, i) => { noticia.n = i + 1; });
  if (!hayEdicion) aviso('No se encontró la tabla «EDICIÓN». ¿El documento usa la plantilla nueva?');
  if (borrador.noticias.length === 0) aviso('No hay noticias aprobadas para importar.');
  return borrador;
}
