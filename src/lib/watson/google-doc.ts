// Convierte la respuesta de la API de Google Docs (documents.get) en tablas.
// Todavía no se ha probado contra un documento real: falta la cuenta de servicio.
import type { Tabla } from './plantilla';

type Elemento = { textRun?: { content?: string; textStyle?: { link?: { url?: string } } } };
type Parte = {
  paragraph?: { elements?: Elemento[] };
  table?: { tableRows?: { tableCells?: { content?: Parte[] }[] }[] };
};
export type DocumentoGoogle = { body?: { content?: Parte[] } };

// Si el texto tiene un enlace escondido ("ver video"), se agrega la dirección.
function textoDeParrafo(parte: Parte) {
  const elementos = parte.paragraph?.elements ?? [];
  const texto = elementos.map((e) => e.textRun?.content ?? '').join('').trim();
  const ocultos = [...new Set(elementos.map((e) => e.textRun?.textStyle?.link?.url).filter(Boolean))]
    .filter((url) => !texto.includes(url!));
  if (ocultos.length === 0) return texto;
  return /^https?:\/\//i.test(texto) || !texto ? texto : ocultos.join(' ');
}

export function tablasDeGoogleDoc(documento: DocumentoGoogle): Tabla[] {
  return (documento.body?.content ?? []).filter((parte) => parte.table).map((parte) =>
    (parte.table!.tableRows ?? []).map((fila) =>
      (fila.tableCells ?? []).map((celda) => (celda.content ?? []).map(textoDeParrafo).filter(Boolean).join('\n\n'))));
}
