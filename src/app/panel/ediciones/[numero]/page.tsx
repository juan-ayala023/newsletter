import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Avisos, Doble, ElegirBloque, ElegirSeccion, nombresBloque } from '../../../../componentes/panel/Campos';
import { cualquierEdicion } from '../../../../lib/edicion';
import { avisos, horaBogota, pendientes, publicada, situacion } from '../../../../lib/panel/reglas';
import { exigirUsuario } from '../../../../lib/panel/sesion';
import { nombresSeccion } from '../../../../lib/textos';
import { cambiarEstado, crearHistoria, guardarEvento, guardarPortada, importarWord, moverHistoria, quitarHistoria } from '../../acciones';

type Props = { params: Promise<{ numero: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Edición ${(await params).numero}` };
}

export default async function EditarEdicion({ params, searchParams }: Props) {
  const usuario = await exigirUsuario();
  const edicion = await cualquierEdicion(Number((await params).numero));
  if (!edicion) notFound();
  const numero = <input type="hidden" name="numero" value={edicion.number} />;
  const aprueba = usuario.role === 'aprobador';
  const faltan = pendientes(edicion);
  const revisar = avisos(edicion);
  const evento = edicion.event;
  const enVivo = publicada(edicion);

  return (
    <>
      <h1>Edición {edicion.number} <span className="estado">{situacion(edicion)}</span></h1>
      <Avisos {...await searchParams} />

      <section className="caja">
        <h2>Revisar y publicar</h2>
        <p className="enlaces">
          {(['es', 'en'] as const).map((idioma) => (
            <span key={idioma}>
              <strong>{idioma === 'es' ? 'Español' : 'Inglés'}:</strong>
              <a href={`/${idioma}/issues/${edicion.number}/`} target="_blank">Sitio</a>
              <a href={`/vista-previa/correo/?edicion=${edicion.number}&idioma=${idioma}`} target="_blank">Correo</a>
              <a href={`/vista-previa/correo/?edicion=${edicion.number}&idioma=${idioma}&descargar=1`}>Descargar correo</a>
              <a href={`/vista-previa/whatsapp/?edicion=${edicion.number}&idioma=${idioma}`} target="_blank">WhatsApp</a>
            </span>
          ))}
        </p>
        {faltan.length > 0 && <ul className="faltan">{faltan.map((f) => <li key={f}>{f}</li>)}</ul>}
        {revisar.length > 0 && <ul className="revisar">{revisar.map((a) => <li key={a}>{a}</li>)}</ul>}
        {edicion.status === 'aprobada' && (
          <p>Aprobada por {edicion.approvedBy ?? 'la carga inicial'}. {enVivo ? 'Está publicada desde' : 'Se publica'} el {horaBogota(edicion.publishAt!).replace('T', ' a las ')}.</p>
        )}
        <form action={cambiarEstado} className="en-linea">
          {numero}
          {edicion.status === 'borrador' && <button name="accion" value="revision" className="secundario">Enviar a revisión</button>}
          {aprueba && (
            <>
              <label>
                Publicar el (hora de Medellín)
                <input type="datetime-local" name="publicar_en" defaultValue={edicion.publishAt ? horaBogota(edicion.publishAt) : `${edicion.date}T13:00`} />
              </label>
              <button name="accion" value="aprobar">{edicion.status === 'aprobada' ? 'Cambiar la hora' : 'Aprobar y programar'}</button>
            </>
          )}
          {(edicion.status === 'en_revision' || (edicion.status === 'aprobada' && aprueba)) && (
            <button name="accion" value="borrador" className="secundario">{enVivo ? 'Retirar del sitio' : 'Devolver a borrador'}</button>
          )}
        </form>
      </section>

      <section className="caja">
        <h2>Historias</h2>
        <table>
          <thead><tr><th>#</th><th>Título</th><th>Sección</th><th>Dónde va</th><th>Orden</th><th /></tr></thead>
          <tbody>
            {edicion.stories.map((n, i) => (
              <tr key={n.slug}>
                <td>{n.n}</td>
                <td><a href={`/panel/ediciones/${edicion.number}/historias/${n.slug}/`}>{n.title.es || n.title.en}</a></td>
                <td>{nombresSeccion[n.section]?.es}</td>
                <td>{nombresBloque[n.block]}</td>
                <td>
                  <form action={moverHistoria} className="botones">
                    {numero}<input type="hidden" name="slug" value={n.slug} />
                    <button name="direccion" value="subir" className="secundario" disabled={i === 0} aria-label="Subir">↑</button>
                    <button name="direccion" value="bajar" className="secundario" disabled={i === edicion.stories.length - 1} aria-label="Bajar">↓</button>
                  </form>
                </td>
                <td>
                  <details>
                    <summary>Eliminar</summary>
                    <form action={quitarHistoria}>
                      {numero}<input type="hidden" name="slug" value={n.slug} />
                      <button className="peligro">Sí, eliminar</button>
                    </form>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3>Agregar historia</h3>
        <form action={crearHistoria}>
          {numero}
          <Doble nombre="titulo" rotulo="Título" maximo={300} />
          <div className="en-linea">
            <ElegirSeccion />
            <ElegirBloque />
            <button>Agregar</button>
          </div>
        </form>
      </section>

      {edicion.status !== 'aprobada' && (
        <section className="caja">
          <details>
            <summary><h2>Importar desde Word</h2></summary>
            <p>Sube el documento con la plantilla aprobada. Solo se importan las noticias con estado «Aprobado» y las que ya están no se tocan. Las fotos y los videos se agregan después, en cada historia.</p>
            <form action={importarWord} className="en-linea">
              {numero}
              <label>Documento (.docx)<input type="file" name="documento" accept=".docx" required /></label>
              <button>Importar</button>
            </form>
          </details>
        </section>
      )}

      <section className="caja">
        <h2>Portada y «En breve»</h2>
        <form action={guardarPortada}>
          {numero}
          <label className="corto">Fecha de la edición<input type="date" name="fecha" defaultValue={edicion.date} required /></label>
          <Doble nombre="frase" rotulo="Frase de la portada" valor={edicion.tagline} maximo={300} />
          {[0, 1, 2].map((i) => (
            <fieldset key={i}>
              <legend>En breve {i + 1}</legend>
              <Doble nombre={`breve${i}`} rotulo="Texto" valor={edicion.brief[i]?.text} maximo={500} filas={2} />
              <label>
                Lleva a
                <select name={`breve${i}_destino`} defaultValue={edicion.brief[i]?.target ?? ''}>
                  <option value="">Ninguna parte</option>
                  {edicion.stories.map((n) => <option key={n.slug} value={n.slug}>{n.title.es || n.title.en}</option>)}
                  {evento && <option value="homecoming">Reserva la fecha</option>}
                </select>
              </label>
            </fieldset>
          ))}
          <button>Guardar portada</button>
        </form>
      </section>

      <section className="caja">
        <details>
          <summary><h2>Reserva la fecha {evento ? `· ${evento.title.es}` : '(sin evento)'}</h2></summary>
          <form action={guardarEvento}>
            {numero}
            <div className="en-linea">
              <label>Fecha y hora del evento<input type="datetime-local" name="fecha_evento" defaultValue={evento ? horaBogota(new Date(evento.date).toISOString()) : ''} /></label>
              <ElegirSeccion valor={evento?.section ?? 'alumni'} />
            </div>
            <Doble nombre="antetitulo" rotulo="Antetítulo" valor={evento?.kicker} maximo={150} />
            <Doble nombre="titulo" rotulo="Título" valor={evento?.title} maximo={300} />
            <Doble nombre="cuando" rotulo="Cuándo (como se lee)" valor={evento?.time} maximo={150} />
            <Doble nombre="texto" rotulo="Texto" valor={evento?.text} maximo={1000} filas={3} />
            <Doble nombre="reto_titulo" rotulo="Título del reto" valor={evento?.challengeTitle} maximo={200} />
            <Doble nombre="reto_texto" rotulo="Texto del reto" valor={evento?.challengeText} maximo={1000} filas={2} />
            <Doble nombre="boton" rotulo="Texto del botón" valor={evento?.cta} maximo={100} />
            <label>Enlace del botón<input name="boton_url" type="url" maxLength={500} defaultValue={evento?.url ?? ''} /></label>
            <Doble nombre="despedida" rotulo="Despedida" valor={evento?.signoff} maximo={200} />
            {evento && <label className="casilla"><input type="checkbox" name="quitar" /> Quitar el evento de esta edición</label>}
            <button>Guardar evento</button>
          </form>
        </details>
      </section>
    </>
  );
}
