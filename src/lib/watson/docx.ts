// Saca las tablas de un documento de Word (.docx) para leer la plantilla de insumos.
// Sin dependencias: un .docx es un zip y solo se necesita word/document.xml.
import { inflateRawSync } from 'node:zlib';
import type { Tabla } from './plantilla';

const MAXIMO_XML = 20 * 1024 * 1024; // contra archivos comprimidos que explotan al abrirlos

function documentoXml(zip: Buffer): string {
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fin < 0) throw new Error('El archivo no es un documento de Word (.docx).');
  let p = zip.readUInt32LE(fin + 16);
  for (let i = 0; i < zip.readUInt16LE(fin + 10); i++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) break;
    const largo = zip.readUInt16LE(p + 28);
    const nombre = zip.toString('utf8', p + 46, p + 46 + largo);
    if (nombre === 'word/document.xml') {
      const metodo = zip.readUInt16LE(p + 10);
      const comprimido = zip.readUInt32LE(p + 20);
      const local = zip.readUInt32LE(p + 42);
      const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const datos = zip.subarray(inicio, inicio + comprimido);
      if (metodo !== 0 && metodo !== 8) throw new Error('El documento usa una compresión que no se puede leer.');
      return (metodo === 8 ? inflateRawSync(datos, { maxOutputLength: MAXIMO_XML }) : datos).toString('utf8');
    }
    p += 46 + largo + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  throw new Error('El archivo no es un documento de Word (.docx).');
}

const entidades: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const texto = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('')
  .replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => entidades[e]);
const trozos = (xml: string, etiqueta: string) => xml.match(new RegExp(`<w:${etiqueta}[ >][\\s\\S]*?</w:${etiqueta}>`, 'g')) ?? [];

export const tablasDeDocx = (zip: Buffer): Tabla[] => trozos(documentoXml(zip), 'tbl').map((tabla) =>
  trozos(tabla, 'tr').map((fila) => trozos(fila, 'tc').map((celda) => trozos(celda, 'p').map(texto).filter(Boolean).join('\n\n'))));
