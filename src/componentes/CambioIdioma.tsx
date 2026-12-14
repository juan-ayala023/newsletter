'use client';
// Enlaces al mismo contenido en el otro idioma.
import { usePathname } from 'next/navigation';
import type { Idioma } from '../lib/edicion';
import { textos } from '../lib/textos';

const enIdioma = (ruta: string, idioma: Idioma) => ruta.replace(/^\/(en|es)(?=\/|$)/, `/${idioma}`);

export function SelectorIdioma({ idioma }: { idioma: Idioma }) {
  const ruta = usePathname();
  return (
    <>
      {(['en', 'es'] as const).map((opcion) => opcion === idioma
        ? <span key={opcion} className="idioma" aria-current="true">{opcion.toUpperCase()}</span>
        : <a key={opcion} className="idioma" href={enIdioma(ruta, opcion)} hrefLang={opcion} lang={opcion} aria-label={opcion === 'es' ? 'Español' : 'English'}>{opcion.toUpperCase()}</a>)}
    </>
  );
}

export function EnlaceOtroIdioma({ idioma }: { idioma: Idioma }) {
  const ruta = usePathname();
  const otro = idioma === 'en' ? 'es' : 'en';
  return <a href={enIdioma(ruta, otro)} hrefLang={otro} lang={otro}>{textos[idioma].otroIdioma}</a>;
}
