import { textos } from '../lib/textos';
import type { Idioma } from '../lib/edicion';
import { SelectorIdioma } from './CambioIdioma';

export function Cabecera({ idioma }: { idioma: Idioma }) {
  const t = textos[idioma];
  return (
    <header className="cabecera">
      <div className="container">
        <div className="interior">
          <a className="marca" href={`/${idioma}/`}><img src="/marca/logo-columbus-horizontal-blanco.svg" alt={t.marca} width={147} height={38} /></a>
          <nav className="derecha" aria-label={t.idioma}>
            <a className="archivo" href={`/${idioma}/issues/`}>{t.archivo}</a>
            <SelectorIdioma idioma={idioma} />
          </nav>
        </div>
      </div>
    </header>
  );
}
