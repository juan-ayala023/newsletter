import { dosCifras, rutaSeccion, type Idioma, type Noticia } from '../lib/edicion';
import { nombresSeccion } from '../lib/textos';

export function Antetitulo({ idioma, noticia, enlazado = false }: { idioma: Idioma; noticia: Noticia; enlazado?: boolean }) {
  const nombre = nombresSeccion[noticia.section][idioma];
  return (
    <p className="kicker" data-seccion={noticia.section}>
      <span className="num">{dosCifras(noticia.n)}</span>
      <span aria-hidden="true">·</span>
      {enlazado ? <a href={rutaSeccion(idioma, noticia.section)}>{nombre}</a> : <span>{nombre}</span>}
    </p>
  );
}
