import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/inter';
import '../../estilos/base.css';
import '../../estilos/portada.css';
import '../../estilos/interiores.css';
import { Cabecera } from '../../componentes/Cabecera';
import { Pie } from '../../componentes/Pie';
import { ultimaEdicion, type Idioma } from '../../lib/edicion';
import { URL_SITIO } from '../../lib/sitio';
import { textos } from '../../lib/textos';

// Se arma en cada visita: una edición programada aparece sola a su hora.
export const dynamic = 'force-dynamic';
// Solo existen /es y /en.
export const dynamicParams = false;
export const generateStaticParams = () => [{ idioma: 'en' }, { idioma: 'es' }];

type Parametros = { params: Promise<{ idioma: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const idioma = (await params).idioma as Idioma;
  const t = textos[idioma];
  if (!t) return {};
  return {
    metadataBase: new URL(URL_SITIO),
    title: { default: `${t.titulo} ${t.tituloAcento} · ${t.marca}`, template: `%s · ${t.marca}` },
    icons: { icon: '/favicon.svg' },
  };
}

export default async function Plantilla({ children, params }: Parametros & { children: React.ReactNode }) {
  const idioma = (await params).idioma as Idioma;
  if (!(idioma in textos)) notFound();
  const ultima = await ultimaEdicion(); // con la base vacía aún no hay ninguna
  return (
    <html lang={idioma}>
      <body>
        <a className="skip-link" href="#contenido">{textos[idioma].saltar}</a>
        <Cabecera idioma={idioma} />
        <main id="contenido" tabIndex={-1}>{children}</main>
        {ultima && <Pie idioma={idioma} edicion={ultima} />}
      </body>
    </html>
  );
}
