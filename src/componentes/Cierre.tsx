'use client';
// Encuesta de satisfacción de la edición. Todavía no guarda los votos:
// eso llega con la base de datos.
import { useState } from 'react';
import type { Idioma } from '../lib/edicion';
import { textos } from '../lib/textos';

export function Cierre({ idioma }: { idioma: Idioma }) {
  const t = textos[idioma];
  const [voto, setVoto] = useState<string | null>(null);

  return (
    <section className="container cierre">
      <div className="opinion">
        <h2 id="titulo-opinion">{t.opinionTitulo}</h2>
        <p>{t.opinionTexto}</p>
        <div className="opciones" role="group" aria-labelledby="titulo-opinion">
          {t.opiniones.map((opcion) => (
            <button key={opcion} type="button" className="btn btn-ghost" aria-pressed={voto === opcion} onClick={() => setVoto(opcion)}>{opcion}</button>
          ))}
        </div>
        {voto && <p className="respuesta" role="status">{t.gracias}</p>}
      </div>
    </section>
  );
}
