import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Portada } from '../../../../componentes/Portada';
import { buscarEdicion, listarEdiciones, type Idioma } from '../../../../lib/edicion';
import { alternas } from '../../../../lib/sitio';
import { textos } from '../../../../lib/textos';

type Parametros = { params: Promise<{ idioma: string; numero: string }> };

export async function generateStaticParams() {
  return (await listarEdiciones()).map((edicion) => ({ numero: String(edicion.number) }));
}

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { idioma, numero } = (await params) as { idioma: Idioma; numero: string };
  const edicion = await buscarEdicion(Number(numero));
  if (!edicion) return {};
  return {
    title: `${textos[idioma].edicion} ${edicion.number}`,
    description: edicion.brief.map((punto) => punto.text[idioma]).join(' '),
    alternates: alternas(idioma, `issues/${edicion.number}/`),
  };
}

export default async function PaginaEdicion({ params }: Parametros) {
  const { idioma, numero } = (await params) as { idioma: Idioma; numero: string };
  const edicion = await buscarEdicion(Number(numero));
  if (!edicion) notFound();
  return <Portada idioma={idioma} edicion={edicion} />;
}
