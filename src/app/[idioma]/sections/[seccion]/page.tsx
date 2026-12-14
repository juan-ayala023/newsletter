import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Tarjeta } from '../../../../componentes/Tarjeta';
import { listarEdiciones, noticiasDeSeccion, rutaEdicion, type Idioma } from '../../../../lib/edicion';
import { alternas } from '../../../../lib/sitio';
import { nombresSeccion, textos } from '../../../../lib/textos';

type Parametros = { params: Promise<{ idioma: string; seccion: string }> };

export const generateStaticParams = () => Object.keys(nombresSeccion).map((seccion) => ({ seccion }));

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { idioma, seccion } = (await params) as { idioma: Idioma; seccion: string };
  if (!Object.hasOwn(nombresSeccion, seccion)) return {};
  return { title: nombresSeccion[seccion][idioma], description: textos[idioma].introSeccion, alternates: alternas(idioma, `sections/${seccion}/`) };
}

export default async function PaginaSeccion({ params }: Parametros) {
  const { idioma, seccion } = (await params) as { idioma: Idioma; seccion: string };
  if (!Object.hasOwn(nombresSeccion, seccion)) notFound();
  const t = textos[idioma];
  const lista = await noticiasDeSeccion(seccion);
  // Las fechas para reservar no son noticias, pero también pertenecen a una sección.
  const eventos = (await listarEdiciones()).filter((edicion) => edicion.event?.section === seccion);

  return (
    <>
      <header className="titulo-pagina">
        <div className="container">
          <h1>{nombresSeccion[seccion][idioma]}</h1>
          <p>{t.introSeccion}</p>
        </div>
      </header>
      <div className="container cuerpo-pagina">
        {eventos.map((edicion) => (
          <p key={edicion.number} className="fila-evento">
            <a href={`${rutaEdicion(idioma, edicion.number)}#homecoming`}>{edicion.event!.title[idioma]}</a>
            <span className="meta">{edicion.event!.time[idioma]} · {t.edicion} {edicion.number}</span>
          </p>
        ))}
        {lista.length === 0 && eventos.length === 0 && <p className="meta">{t.sinHistorias}</p>}
        <div className="rejilla">
          <div className="celdas">
            {lista.map((r) => <Tarjeta key={`${r.edicion.number}-${r.noticia.slug}`} idioma={idioma} edicion={r.edicion} noticia={r.noticia} conEdicion nivel="h2" />)}
          </div>
        </div>
      </div>
    </>
  );
}
