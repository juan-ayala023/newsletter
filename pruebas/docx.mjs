// Saca las tablas de un .docx, solo para probar la plantilla en este computador.
import fs from 'node:fs';
import zlib from 'node:zlib';

function documentoXml(ruta) {
  const z = fs.readFileSync(ruta);
  const fin = z.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = z.readUInt32LE(fin + 16);
  for (let i = 0; i < z.readUInt16LE(fin + 10); i++) {
    const largo = z.readUInt16LE(p + 28);
    const nombre = z.toString('utf8', p + 46, p + 46 + largo);
    if (nombre === 'word/document.xml') {
      const local = z.readUInt32LE(p + 42);
      const inicio = local + 30 + z.readUInt16LE(local + 26) + z.readUInt16LE(local + 28);
      const datos = z.subarray(inicio, inicio + z.readUInt32LE(p + 20));
      return (z.readUInt16LE(p + 10) === 8 ? zlib.inflateRawSync(datos) : datos).toString('utf8');
    }
    p += 46 + largo + z.readUInt16LE(p + 30) + z.readUInt16LE(p + 32);
  }
  throw new Error('No es un documento de Word: ' + ruta);
}

const entidades = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const texto = (xml) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('')
  .replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => entidades[e]);
const trozos = (xml, etiqueta) => xml.match(new RegExp(`<w:${etiqueta}[ >][\\s\\S]*?</w:${etiqueta}>`, 'g')) ?? [];

export const tablasDeDocx = (ruta) => trozos(documentoXml(ruta), 'tbl').map((tabla) =>
  trozos(tabla, 'tr').map((fila) => trozos(fila, 'tc').map((celda) => trozos(celda, 'p').map(texto).filter(Boolean).join('\n\n'))));
