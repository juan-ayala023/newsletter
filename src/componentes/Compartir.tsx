'use client';
import { useState } from 'react';
import type { Idioma } from '../lib/edicion';
import { textos } from '../lib/textos';

export function Compartir({ idioma, titulo, url }: { idioma: Idioma; titulo: string; url: string }) {
  const t = textos[idioma];
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt(t.copiarEnlace, url); // sin https el navegador no deja copiar solo
    }
  }

  return (
    <div className="compartir" role="group" aria-label={t.compartir}>
      <span className="rotulo">{t.compartir}</span>
      <a className="btn btn-navy" href={`https://wa.me/?text=${encodeURIComponent(`${titulo} — ${url}`)}`} target="_blank" rel="noopener">WhatsApp</a>
      <a className="btn btn-ghost" href={`mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(url)}`}>{t.correo}</a>
      <button type="button" className="btn btn-ghost" onClick={copiar}>{copiado ? t.enlaceCopiado : t.copiarEnlace}</button>
    </div>
  );
}
