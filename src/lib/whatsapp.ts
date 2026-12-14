// Texto para pegar en WhatsApp (*así* se ve en negrilla). No envía nada.
import { fechaLarga, rutaEdicion, type Edicion, type Idioma } from './edicion';
import { textos } from './textos';

export function textoWhatsapp(edicion: Edicion, idioma: Idioma, base: string) {
  const t = textos[idioma];
  return [
    `*${t.titulo} ${t.tituloAcento}*`,
    `${t.edicion} ${edicion.number} · ${fechaLarga(edicion.date, idioma)}`,
    '',
    ...edicion.brief.map((punto) => `• ${punto.text[idioma]}`),
    '',
    `${t.verEdicion}: ${base}${rutaEdicion(idioma, edicion.number)}`,
  ].join('\n');
}
