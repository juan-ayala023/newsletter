// Dirección pública del sitio y enlaces alternos por idioma, para SEO.
import type { Idioma } from './edicion';

export const URL_SITIO = process.env.URL_SITIO ?? 'https://newsletter.columbus.edu.co';

/** `resto` es la ruta sin el idioma, por ejemplo "issues/82/". */
export function alternas(idioma: Idioma, resto = '') {
  return { canonical: `/${idioma}/${resto}`, languages: { en: `/en/${resto}`, es: `/es/${resto}` } };
}
