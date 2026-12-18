import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Portada } from '../../componentes/Portada';
import { ultimaEdicion, type Idioma } from '../../lib/edicion';
import { alternas } from '../../lib/sitio';

type Parametros = { params: Promise<{ idioma: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const idioma = (await params).idioma as Idioma;
  const edicion = await ultimaEdicion();
  return { description: edicion?.brief.map((punto) => punto.text[idioma]).join(' '), alternates: alternas(idioma) };
}

export default async function Inicio({ params }: Parametros) {
  const idioma = (await params).idioma as Idioma;
  const edicion = await ultimaEdicion();
  if (!edicion) notFound();
  return <Portada idioma={idioma} edicion={edicion} />;
}
