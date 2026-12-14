import type { Metadata } from 'next';
import { Antetitulo } from '../../../componentes/Antetitulo';
import { Tarjeta } from '../../../componentes/Tarjeta';
import { buscarNoticias, fechaLarga, listarEdiciones, rutaEdicion, rutaNoticia, type Idioma } from '../../../lib/edicion';
import { alternas } from '../../../lib/sitio';
import { nombresSeccion, textos } from '../../../lib/textos';

type Parametros = {
  params: Promise<{ idioma: string }>;
  searchParams: Promise<{ q?: string | string[]; seccion?: string | string[] }>;
};

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const idioma = (await params).idioma as Idioma;
  return { title: textos[idioma].archivo, description: textos[idioma].introArchivo, alternates: alternas(idioma, 'issues/') };
}

const uno = (valor: string | string[] | undefined) => (typeof valor === 'string' ? valor : '');

export default async function Archivo({ params, searchParams }: Parametros) {
  const idioma = (await params).idioma as Idioma;
  const t = textos[idioma];
  const filtros = await searchParams;
  const consulta = uno(filtros.q).slice(0, 100).trim();
  const seccion = Object.hasOwn(nombresSeccion, uno(filtros.seccion)) ? uno(filtros.seccion) : '';
  const buscando = Boolean(consulta || seccion);
  const resultados = buscando ? await buscarNoticias(idioma, consulta, seccion) : [];

  return (
    <>
      <header className="titulo-pagina">
        <div className="container">
          <h1>{t.archivo}</h1>
          <p>{t.introArchivo}</p>
          <form className="buscador" role="search" action={`/${idioma}/issues/`}>
            <label className="visually-hidden" htmlFor="q">{t.buscar}</label>
            <input id="q" name="q" type="search" defaultValue={consulta} placeholder={t.buscar} maxLength={100} />
            <label className="visually-hidden" htmlFor="seccion">{t.secciones}</label>
            <select id="seccion" name="seccion" defaultValue={seccion}>
              <option value="">{t.todasSecciones}</option>
              {Object.entries(nombresSeccion).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre[idioma]}</option>)}
            </select>
            <button type="submit" className="btn btn-navy">{t.boton}</button>
          </form>
        </div>
      </header>

      <div className="container cuerpo-pagina">
        {buscando ? (
          <>
            <p className="meta" role="status">{resultados.length ? `${resultados.length} ${resultados.length === 1 ? t.resultado : t.resultados}` : t.sinResultados}</p>
            <div className="rejilla">
              <div className="celdas">
                {resultados.map((r) => <Tarjeta key={`${r.edicion.number}-${r.noticia.slug}`} idioma={idioma} edicion={r.edicion} noticia={r.noticia} conEdicion nivel="h2" />)}
              </div>
            </div>
          </>
        ) : (
          <ol className="lista-ediciones">
            {(await listarEdiciones()).map((edicion) => (
              <li key={edicion.number}>
                <div className="datos">
                  <p className="numero-grande"><span>{t.edicion}</span> <b>{edicion.number}</b></p>
                  <p className="meta"><time dateTime={edicion.date}>{fechaLarga(edicion.date, idioma)}</time></p>
                  {edicion.demo && <p className="muestra">{t.muestra}</p>}
                </div>
                <div>
                  <h2><a href={rutaEdicion(idioma, edicion.number)}>{edicion.tagline[idioma]}</a></h2>
                  <ul>
                    {edicion.stories.slice(0, 3).map((noticia) => (
                      <li key={noticia.slug}>
                        <Antetitulo idioma={idioma} noticia={noticia} />
                        <a href={rutaNoticia(idioma, edicion.number, noticia.slug)}>{noticia.title[idioma]}</a>
                      </li>
                    ))}
                  </ul>
                  <a className="more-link" href={rutaEdicion(idioma, edicion.number)}>{t.verEdicion}</a>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
