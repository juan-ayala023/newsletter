import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Antetitulo } from '../../../../../componentes/Antetitulo';
import { Cierre } from '../../../../../componentes/Cierre';
import { Compartir } from '../../../../../componentes/Compartir';
import { Medio } from '../../../../../componentes/Medio';
import { Tarjeta } from '../../../../../componentes/Tarjeta';
import { fechaLarga, noticiasDeSeccion, rutaEdicion, rutaNoticia, rutaSeccion, type Idioma } from '../../../../../lib/edicion';
import { edicionParaVer } from '../../../../../lib/panel/sesion';
import { alternas, URL_SITIO } from '../../../../../lib/sitio';
import { nombresSeccion, textos } from '../../../../../lib/textos';

type Parametros = { params: Promise<{ idioma: string; numero: string; slug: string }> };

async function buscar(params: Parametros['params']) {
  const { idioma, numero, slug } = await params;
  const edicion = await edicionParaVer(Number(numero));
  const posicion = edicion?.stories.findIndex((noticia) => noticia.slug === slug) ?? -1;
  if (!edicion || posicion < 0) notFound();
  return { idioma: idioma as Idioma, edicion, posicion, noticia: edicion.stories[posicion] };
}

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { idioma, edicion, noticia } = await buscar(params);
  const resto = `issues/${edicion.number}/${noticia.slug}/`;
  return {
    title: noticia.title[idioma],
    description: noticia.excerpt[idioma],
    alternates: alternas(idioma, resto),
    openGraph: {
      type: 'article', title: noticia.title[idioma], description: noticia.excerpt[idioma],
      url: `/${idioma}/${resto}`, publishedTime: edicion.date, images: noticia.media.image ? [noticia.media.image] : undefined,
    },
  };
}

export default async function PaginaNoticia({ params }: Parametros) {
  const { idioma, edicion, posicion, noticia } = await buscar(params);
  const t = textos[idioma];
  const titulo = noticia.title[idioma];
  const seccion = nombresSeccion[noticia.section][idioma];
  const url = `${URL_SITIO}${rutaNoticia(idioma, edicion.number, noticia.slug)}`;
  const previa = edicion.stories[posicion - 1];
  const proxima = edicion.stories[posicion + 1];
  const relacionadas = (await noticiasDeSeccion(noticia.section)).filter((r) => r.edicion.number !== edicion.number).slice(0, 3);
  // Datos estructurados para los buscadores. Se escapa "<" para que no pueda cerrar la etiqueta.
  const datos = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'NewsArticle',
    headline: titulo, description: noticia.excerpt[idioma], datePublished: edicion.date,
    inLanguage: idioma, articleSection: seccion, mainEntityOfPage: url,
    publisher: { '@type': 'Organization', name: 'The Columbus School', url: 'https://www.columbus.edu.co' },
  }).replace(/</g, '\\u003c');

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datos }} />
      <article className="historia">
        <div className="container angosto">
          <nav className="migas" aria-label={t.migas}>
            <ol>
              <li><a href={rutaEdicion(idioma, edicion.number)}>{t.edicion} {edicion.number}</a></li>
              <li><a href={rutaSeccion(idioma, noticia.section)}>{seccion}</a></li>
            </ol>
          </nav>
          <Antetitulo idioma={idioma} noticia={noticia} enlazado />
          <h1>{titulo}</h1>
          <p className="meta"><time dateTime={edicion.date}>{fechaLarga(edicion.date, idioma)}</time> · {t.edicion} {edicion.number}</p>
        </div>
        <div className="container ancho">
          <Medio idioma={idioma} medio={noticia.media} titulo={titulo} />
        </div>
        <div className="container angosto">
          <Compartir idioma={idioma} titulo={titulo} url={url} />
          <p className="entradilla">{noticia.excerpt[idioma]}</p>
          {noticia.body?.[idioma].split(/\n{2,}/).map((parrafo, i) => <p key={i} className="parrafo">{parrafo}</p>)}
          {noticia.author && <p className="meta">{noticia.author}</p>}
          {noticia.button && <p><a className="btn btn-navy" href={noticia.button.url} target="_blank" rel="noopener">{noticia.button.text[idioma] || t.leerHistoria}</a></p>}
          {!noticia.body && noticia.legacyUrl && <a className="more-link" href={noticia.legacyUrl} target="_blank" rel="noopener">{t.verOriginal}</a>}
          <Cierre idioma={idioma} edicion={edicion.number} secciones={[noticia.section]} />
          <nav className="pasar" aria-label={`${t.anterior} / ${t.siguiente}`}>
            {previa
              ? <a href={rutaNoticia(idioma, edicion.number, previa.slug)}><span className="direccion">← {t.anterior}</span><span className="t">{previa.title[idioma]}</span></a>
              : <span />}
            {proxima
              ? <a className="derecha" href={rutaNoticia(idioma, edicion.number, proxima.slug)}><span className="direccion">{t.siguiente} →</span><span className="t">{proxima.title[idioma]}</span></a>
              : <span />}
          </nav>
        </div>
      </article>
      {relacionadas.length > 0 && (
        <section className="rejilla tarjetas" aria-labelledby="titulo-relacionadas">
          <div className="container block">
            <div className="block-head"><h2 id="titulo-relacionadas">{t.masDe} {seccion}</h2></div>
            <div className="celdas">
              {relacionadas.map((r) => <Tarjeta key={r.noticia.slug} idioma={idioma} edicion={r.edicion} noticia={r.noticia} tarjeta conEdicion />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
