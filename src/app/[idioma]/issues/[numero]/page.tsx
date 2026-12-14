import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Portada } from '../../../../componentes/Portada';
import type { Idioma } from '../../../../lib/edicion';
import { edicionParaVer } from '../../../../lib/panel/sesion';
import { alternas } from '../../../../lib/sitio';
import { textos } from '../../../../lib/textos';

type Parametros = { params: Promise<{ idioma: string; numero: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { idioma, numero } = (await params) as { idioma: Idioma; numero: string };
  const edicion = await edicionParaVer(Number(numero));
  if (!edicion) return {};
  return {
    title: `${textos[idioma].edicion} ${edicion.number}`,
    description: edicion.brief.map((punto) => punto.text[idioma]).join(' '),
    alternates: alternas(idioma, `issues/${edicion.number}/`),
  };
}

export default async function PaginaEdicion({ params }: Parametros) {
  const { idioma, numero } = (await params) as { idioma: Idioma; numero: string };
  const edicion = await edicionParaVer(Number(numero));
  if (!edicion) notFound();
  return (
    <>
      {edicion.preview && <p className="aviso-previa">Vista previa: esta edición todavía no está publicada.</p>}
      <Portada idioma={idioma} edicion={edicion} />
    </>
  );
}
