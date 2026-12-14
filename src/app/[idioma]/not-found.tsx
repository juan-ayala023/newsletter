import { textos } from '../../lib/textos';

export default function NoExiste() {
  return (
    <div className="container cuerpo-pagina no-existe">
      {(['es', 'en'] as const).map((idioma) => (
        <p key={idioma} lang={idioma}>{textos[idioma].noExiste}. <a href={`/${idioma}/`}>{textos[idioma].volver}</a></p>
      ))}
    </div>
  );
}
