'use client';
// Foto, video o marcador de posición. El reproductor de Vimeo se carga al dar clic.
import { useState } from 'react';
import type { Idioma, Medio as DatosMedio } from '../lib/edicion';
import { textos } from '../lib/textos';

type Props = {
  idioma: Idioma;
  medio: DatosMedio;
  titulo: string;
  proporcion?: string;
  tono?: 'claro' | 'tarjeta' | 'oscuro';
  redondeado?: boolean;
};

export function Medio({ idioma, medio, titulo, proporcion = '16/9', tono = 'claro', redondeado = true }: Props) {
  const [reproduciendo, setReproduciendo] = useState(false);
  const etiqueta = medio.label[idioma];
  const marco = (
    <figure className={`medio ${tono}${redondeado ? ' redondeado' : ''}`} style={{ aspectRatio: proporcion }}>
      {medio.image
        ? <>
            <img src={medio.image} alt={etiqueta} loading="lazy" decoding="async" />
            {medio.vimeoId && <span className="vacio" aria-hidden="true"><span className="play"><svg width="32" height="32" viewBox="0 0 24 24" fill="#101418"><path d="M7 4.5v15l13-7.5z" /></svg></span></span>}
          </>
        : (
          <div className="vacio" role="img" aria-label={etiqueta}>
            {medio.type === 'video' && (
              <span className="play" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="#101418"><path d="M7 4.5v15l13-7.5z" /></svg>
              </span>
            )}
            <span className="etiqueta" aria-hidden="true">{etiqueta}</span>
          </div>
        )}
    </figure>
  );

  if (!medio.vimeoId) return marco;

  return (
    <div className={`video${reproduciendo ? ' reproduciendo' : ''}`} style={{ aspectRatio: proporcion }}>
      {reproduciendo
        ? <iframe
            src={`https://player.vimeo.com/video/${encodeURIComponent(medio.vimeoId)}?autoplay=1&dnt=1`}
            title={titulo}
            allow="autoplay; fullscreen; picture-in-picture"
          />
        : <button type="button" onClick={() => setReproduciendo(true)} aria-label={`${textos[idioma].reproducir}: ${titulo}`}>{marco}</button>}
    </div>
  );
}
