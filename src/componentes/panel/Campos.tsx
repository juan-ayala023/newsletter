// Piezas de los formularios del panel.
import type { Bilingue } from '../../lib/edicion';
import { nombresSeccion } from '../../lib/textos';

export const nombresBloque: Record<string, string> = {
  lead: 'Principal', watch: 'Videos', around: 'En el colegio', community: 'Nuestra comunidad',
};

/** Un campo en español y otro en inglés, lado a lado. */
export function Doble({ nombre, rotulo, valor, maximo, filas }: {
  nombre: string; rotulo: string; valor?: Bilingue; maximo: number; filas?: number;
}) {
  return (
    <div className="doble">
      {(['es', 'en'] as const).map((idioma) => (
        <label key={idioma}>
          {rotulo} · {idioma === 'es' ? 'español' : 'inglés'}
          {filas
            ? <textarea name={`${nombre}_${idioma}`} rows={filas} maxLength={maximo} defaultValue={valor?.[idioma] ?? ''} />
            : <input name={`${nombre}_${idioma}`} maxLength={maximo} defaultValue={valor?.[idioma] ?? ''} />}
        </label>
      ))}
    </div>
  );
}

export function ElegirSeccion({ valor }: { valor?: string }) {
  return (
    <label>
      Sección
      <select name="seccion" defaultValue={valor ?? ''} required>
        <option value="" disabled>Elige…</option>
        {Object.entries(nombresSeccion).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre.es}</option>)}
      </select>
    </label>
  );
}

export function ElegirBloque({ valor = 'around' }: { valor?: string }) {
  return (
    <label>
      Dónde va
      <select name="bloque" defaultValue={valor}>
        {Object.entries(nombresBloque).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
      </select>
    </label>
  );
}

export function Avisos({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p className="aviso mal" role="alert">{error}</p>;
  if (ok) return <p className="aviso bien" role="status">{ok}</p>;
  return null;
}
