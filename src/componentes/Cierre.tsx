'use client';
// Encuesta de satisfacción por sección, para ver cómo evoluciona cada una.
// Todavía no guarda los votos: eso llega con la base de datos.
import { useState } from 'react';
import type { Idioma } from '../lib/edicion';
import { nombresSeccion, textos } from '../lib/textos';

export function Cierre({ idioma, secciones }: { idioma: Idioma; secciones: string[] }) {
  const t = textos[idioma];
  const [votos, setVotos] = useState<Record<string, string>>({});

  return (
    <section className="cierre" aria-labelledby="titulo-opinion">
      <div className="opinion">
        <h2 id="titulo-opinion">{secciones.length === 1 ? t.opinionSeccion : t.opinionTitulo}</h2>
        <p>{t.opinionTexto}</p>
        {secciones.map((seccion) => (
          <div key={seccion} className="votacion" role="group" aria-label={nombresSeccion[seccion][idioma]}>
            <span className="nombre">{nombresSeccion[seccion][idioma]}</span>
            <div className="opciones">
              {t.opiniones.map((opcion) => (
                <button key={opcion} type="button" className="btn btn-ghost" aria-pressed={votos[seccion] === opcion}
                  onClick={() => setVotos({ ...votos, [seccion]: opcion })}>{opcion}</button>
              ))}
            </div>
          </div>
        ))}
        {Object.keys(votos).length > 0 && <p className="respuesta" role="status">{t.gracias}</p>}
      </div>
    </section>
  );
}
