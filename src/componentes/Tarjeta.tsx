import { fechaLarga, rutaNoticia, type Edicion, type Idioma, type Noticia } from '../lib/edicion';
import { textos } from '../lib/textos';
import { Antetitulo } from './Antetitulo';
import { Medio } from './Medio';

type Props = {
  idioma: Idioma;
  edicion: Edicion;
  noticia: Noticia;
  tarjeta?: boolean;
  conEdicion?: boolean; // en secciones y búsqueda se indica de qué edición es
  nivel?: 'h2' | 'h3';
  ancla?: boolean;
};

export function Tarjeta({ idioma, edicion, noticia, tarjeta = false, conEdicion = false, nivel = 'h3', ancla = false }: Props) {
  const t = textos[idioma];
  const enlace = rutaNoticia(idioma, edicion.number, noticia.slug);
  const Titulo = nivel;
  return (
    <article className="nota" id={ancla ? noticia.slug : undefined}>
      <a href={enlace} tabIndex={-1} aria-hidden="true" className="enlace-medio">
        <Medio idioma={idioma} medio={{ ...noticia.media, vimeoId: undefined }} titulo={noticia.title[idioma]}
          proporcion={tarjeta ? '16/9' : '3/2'} tono={tarjeta ? 'tarjeta' : 'claro'} redondeado={!tarjeta} />
      </a>
      <div className="texto">
        <Antetitulo idioma={idioma} noticia={noticia} />
        <Titulo><a href={enlace}>{noticia.title[idioma]}</a></Titulo>
        <p>{noticia.excerpt[idioma]}</p>
        {conEdicion
          ? <p className="meta">{t.edicion} {edicion.number} · {fechaLarga(edicion.date, idioma)}</p>
          : <a className="more-link" href={enlace} aria-label={`${t.leerHistoria}: ${noticia.title[idioma]}`}>{t.leerHistoria}</a>}
      </div>
    </article>
  );
}
