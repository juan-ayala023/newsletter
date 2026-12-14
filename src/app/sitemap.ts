import type { MetadataRoute } from 'next';
import { listarEdiciones } from '../lib/edicion';
import { URL_SITIO } from '../lib/sitio';
import { nombresSeccion } from '../lib/textos';

export const dynamic = 'force-dynamic';

export default async function mapa(): Promise<MetadataRoute.Sitemap> {
  const ediciones = (await listarEdiciones()).filter((edicion) => !edicion.demo);
  const rutas = [
    '', 'issues/',
    ...Object.keys(nombresSeccion).map((seccion) => `sections/${seccion}/`),
    ...ediciones.flatMap((edicion) => [`issues/${edicion.number}/`, ...edicion.stories.map((n) => `issues/${edicion.number}/${n.slug}/`)]),
  ];
  return rutas.flatMap((ruta) => ['es', 'en'].map((idioma) => ({ url: `${URL_SITIO}/${idioma}/${ruta}` })));
}
