// Portada de una edición: mismo orden de bloques que el mockup.
import { fechaLarga, noticiasDe, rutaNoticia, type Edicion, type Idioma, type Noticia } from '../lib/edicion';
import { textos } from '../lib/textos';
import { Antetitulo } from './Antetitulo';
import { Tarjeta } from './Tarjeta';
import { Cierre } from './Cierre';
import { Medio } from './Medio';

function Encabezado({ idioma, edicion }: { idioma: Idioma; edicion: Edicion }) {
  const t = textos[idioma];
  const cifras = [
    { total: edicion.stories.length + (edicion.event ? 1 : 0), nombre: t.historias },
    { total: edicion.stories.filter((noticia) => noticia.media.type === 'video').length, nombre: t.videos },
    { total: edicion.event ? 1 : 0, nombre: t.fechas },
  ].filter((cifra) => cifra.total > 0);

  return (
    <section className="encabezado" aria-labelledby="titulo-portada">
      <div className="container interior">
        <p className="numero">{t.edicion} {edicion.number} · <time dateTime={edicion.date}>{fechaLarga(edicion.date, idioma)}</time></p>
        <h1 id="titulo-portada">{t.titulo} <span className="acento">{t.tituloAcento}</span></h1>
        <ul className="cifras">
          {cifras.map((cifra) => <li key={cifra.nombre} className="cifra">{cifra.total} {cifra.nombre}</li>)}
          {edicion.tagline[idioma] && <li className="frase">{edicion.tagline[idioma]}</li>}
        </ul>
      </div>
    </section>
  );
}

function EnBreve({ idioma, edicion }: { idioma: Idioma; edicion: Edicion }) {
  if (edicion.brief.length === 0) return null;
  return (
    <section className="container en-breve" aria-labelledby="titulo-breve">
      <h2 id="titulo-breve">{textos[idioma].enBreve}</h2>
      <ol>
        {edicion.brief.map((punto, i) => (
          <li key={i}>
            <a href={punto.target ? `#${punto.target}` : undefined}>
              <span className="n" aria-hidden="true">{i + 1}</span>
              <span className="t">{punto.text[idioma]}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Principal({ idioma, numero, noticia }: { idioma: Idioma; numero: number; noticia: Noticia }) {
  const t = textos[idioma];
  const enlace = rutaNoticia(idioma, numero, noticia.slug);
  return (
    <article className="container principal" id={noticia.slug}>
      <a href={enlace} tabIndex={-1} aria-hidden="true" className="enlace-medio">
        <Medio idioma={idioma} medio={noticia.media} titulo={noticia.title[idioma]} />
      </a>
      <div className="columnas">
        <div className="titular">
          <Antetitulo idioma={idioma} noticia={noticia} enlazado />
          <h2><a href={enlace}>{noticia.title[idioma]}</a></h2>
        </div>
        <div className="resumen">
          <p>{noticia.excerpt[idioma]}</p>
          <a className="btn btn-navy" href={enlace}>{noticia.section === 'editorial' ? t.leerEditorial : t.leerHistoria}</a>
        </div>
      </div>
    </article>
  );
}

function Videos({ idioma, numero, lista }: { idioma: Idioma; numero: number; lista: Noticia[] }) {
  const t = textos[idioma];
  return (
    <section className="videos on-dark" aria-labelledby="titulo-videos">
      <div className="container block">
        <div className="block-head">
          <h2 id="titulo-videos">{t.paraVer}</h2>
          <span className="count">{lista.length} {t.videos}</span>
        </div>
        <div className="carril">
          {lista.map((noticia) => (
            <article key={noticia.slug} id={noticia.slug} className="pieza">
              <Medio idioma={idioma} medio={noticia.media} titulo={noticia.title[idioma]} proporcion="4/5" tono="oscuro" />
              <Antetitulo idioma={idioma} noticia={noticia} />
              <h3><a href={rutaNoticia(idioma, numero, noticia.slug)}>{noticia.title[idioma]}</a></h3>
              <p>{noticia.excerpt[idioma]}</p>
              <a className="more-link" href={rutaNoticia(idioma, numero, noticia.slug)}>{t.leerHistoria}</a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ReservaFecha({ idioma, evento }: { idioma: Idioma; evento: NonNullable<Edicion['event']> }) {
  const dia = new Intl.DateTimeFormat(idioma === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', timeZone: 'America/Bogota' }).format(new Date(evento.date));
  return (
    <section className="reserva" id="homecoming" aria-labelledby="titulo-evento">
      <div className="container interior">
        <div className="fecha">
          <span className="antes">{evento.kicker[idioma]}</span>
          <time dateTime={evento.date} className="dia">{dia}</time>
          <span className="cuando">{evento.time[idioma]}</span>
        </div>
        <div className="cuerpo">
          <h2 id="titulo-evento">{evento.title[idioma]}</h2>
          <p className="texto">{evento.text[idioma]}</p>
          <div className="reto">
            <h3>{evento.challengeTitle[idioma]}</h3>
            <p>{evento.challengeText[idioma]}</p>
          </div>
          <a className="btn btn-ink" href={evento.url} target="_blank" rel="noopener">{evento.cta[idioma]}</a>
          <p className="firma">{evento.signoff[idioma]}</p>
        </div>
      </div>
    </section>
  );
}

function Rejilla({ idioma, edicion, lista, titulo, id, tarjetas = false }: { idioma: Idioma; edicion: Edicion; lista: Noticia[]; titulo: string; id: string; tarjetas?: boolean }) {
  if (lista.length === 0) return null;
  return (
    <section className={`rejilla${tarjetas ? ' tarjetas' : ''}`} aria-labelledby={id}>
      <div className="container block">
        <div className="block-head"><h2 id={id}>{titulo}</h2></div>
        <div className="celdas">
          {lista.map((noticia) => <Tarjeta key={noticia.slug} idioma={idioma} edicion={edicion} noticia={noticia} tarjeta={tarjetas} ancla />)}
        </div>
      </div>
    </section>
  );
}

export function Portada({ idioma, edicion }: { idioma: Idioma; edicion: Edicion }) {
  const t = textos[idioma];
  const [principal] = noticiasDe(edicion, 'lead');
  const videos = noticiasDe(edicion, 'watch');
  return (
    <>
      <Encabezado idioma={idioma} edicion={edicion} />
      <EnBreve idioma={idioma} edicion={edicion} />
      {principal && <Principal idioma={idioma} numero={edicion.number} noticia={principal} />}
      {videos.length > 0 && <Videos idioma={idioma} numero={edicion.number} lista={videos} />}
      {edicion.event && <ReservaFecha idioma={idioma} evento={edicion.event} />}
      <Rejilla idioma={idioma} edicion={edicion} lista={noticiasDe(edicion, 'around')} titulo={t.enElColegio} id="titulo-colegio" />
      <Rejilla idioma={idioma} edicion={edicion} lista={noticiasDe(edicion, 'community')} titulo={t.comunidad} id="titulo-comunidad" tarjetas />
      <div className="container">
        <Cierre idioma={idioma} edicion={edicion.number} secciones={[...new Set(edicion.stories.map((noticia) => noticia.section))]} />
      </div>
    </>
  );
}
