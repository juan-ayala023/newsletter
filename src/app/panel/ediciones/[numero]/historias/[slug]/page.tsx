import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Avisos, Doble, ElegirBloque, ElegirSeccion } from '../../../../../../componentes/panel/Campos';
import { cualquierEdicion } from '../../../../../../lib/edicion';
import { exigirUsuario } from '../../../../../../lib/panel/sesion';
import { guardarHistoria } from '../../../../acciones';

type Props = {
  params: Promise<{ numero: string; slug: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export const metadata: Metadata = { title: 'Historia' };

export default async function EditarHistoria({ params, searchParams }: Props) {
  await exigirUsuario();
  const { numero, slug } = await params;
  const edicion = await cualquierEdicion(Number(numero));
  const noticia = edicion?.stories.find((n) => n.slug === slug);
  if (!edicion || !noticia) notFound();

  return (
    <>
      <p><a href={`/panel/ediciones/${edicion.number}/`}>← Edición {edicion.number}</a></p>
      <h1>{noticia.title.es || noticia.title.en}</h1>
      <Avisos {...await searchParams} />
      <p><a href={`/es/issues/${edicion.number}/${noticia.slug}/`} target="_blank">Ver en español</a> · <a href={`/en/issues/${edicion.number}/${noticia.slug}/`} target="_blank">Ver en inglés</a></p>

      <section className="caja">
        <form action={guardarHistoria}>
          <input type="hidden" name="numero" value={edicion.number} />
          <input type="hidden" name="slug" value={noticia.slug} />
          <div className="en-linea">
            <ElegirSeccion valor={noticia.section} />
            <ElegirBloque valor={noticia.block} />
          </div>
          <Doble nombre="titulo" rotulo="Título" valor={noticia.title} maximo={300} />
          <Doble nombre="resumen" rotulo="Resumen" valor={noticia.excerpt} maximo={1000} filas={3} />
          <Doble nombre="texto" rotulo="Texto completo" valor={noticia.body} maximo={30000} filas={10} />
          <label>Autor<input name="autor" maxLength={150} defaultValue={noticia.author ?? ''} /></label>

          <fieldset>
            <legend>Foto y video</legend>
            {noticia.media.image && (
              <>
                <img src={noticia.media.image} alt="" className="miniatura" />
                <label className="casilla"><input type="checkbox" name="quitar_foto" /> Quitar esta foto</label>
              </>
            )}
            <label>Foto (JPG o PNG, máximo 3 MB)<input type="file" name="foto" accept="image/jpeg,image/png" /></label>
            <label>Video de Vimeo (enlace o número)<input name="vimeo" maxLength={200} defaultValue={noticia.media.vimeoId ?? ''} /></label>
            <Doble nombre="pie" rotulo="Descripción de la foto o video" valor={noticia.media.label} maximo={300} />
          </fieldset>

          <fieldset>
            <legend>Botón (opcional)</legend>
            <label>Enlace<input name="boton_url" type="url" maxLength={500} defaultValue={noticia.button?.url ?? ''} /></label>
            <Doble nombre="boton" rotulo="Texto" valor={noticia.button?.text} maximo={100} />
          </fieldset>
          <button>Guardar historia</button>
        </form>
      </section>
    </>
  );
}
