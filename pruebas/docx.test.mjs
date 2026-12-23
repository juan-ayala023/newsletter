import assert from 'node:assert/strict';
import test from 'node:test';
import { crc32, deflateRawSync } from 'node:zlib';
import { tablasDeDocx } from '../src/lib/watson/docx.ts';

// Arma un zip mínimo con un solo archivo, como lo guarda Word.
function zip(nombre, contenido) {
  const datos = deflateRawSync(Buffer.from(contenido));
  const n = Buffer.from(nombre);
  const cabecera = (firma, extra) => { const b = Buffer.alloc(firma === 0x04034b50 ? 30 : 46); b.writeUInt32LE(firma, 0); return b; };
  const local = cabecera(0x04034b50);
  local.writeUInt16LE(8, 8); local.writeUInt32LE(crc32(contenido), 14); local.writeUInt32LE(datos.length, 18);
  local.writeUInt32LE(contenido.length, 22); local.writeUInt16LE(n.length, 26);
  const central = cabecera(0x02014b50);
  central.writeUInt16LE(8, 10); central.writeUInt32LE(crc32(contenido), 16); central.writeUInt32LE(datos.length, 20);
  central.writeUInt32LE(contenido.length, 24); central.writeUInt16LE(n.length, 28); central.writeUInt32LE(0, 42);
  const medio = Buffer.concat([local, n, datos]);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(1, 8); fin.writeUInt16LE(1, 10);
  fin.writeUInt32LE(central.length + n.length, 12); fin.writeUInt32LE(medio.length, 16);
  return Buffer.concat([medio, central, n, fin]);
}

const celda = (t) => `<w:tc><w:p><w:r><w:t>${t}</w:t></w:r></w:p></w:tc>`;
const fila = (...c) => `<w:tr>${c.map(celda).join('')}</w:tr>`;

test('saca las filas y celdas de una tabla de Word', () => {
  const xml = `<w:document><w:body><w:p><w:r><w:t>Fuera</w:t></w:r></w:p><w:tbl>${fila('EDICIÓN', 'Español')}${fila('Título', 'Uno &amp; dos', 'One')}</w:tbl></w:body></w:document>`;
  assert.deepEqual(tablasDeDocx(zip('word/document.xml', xml)), [[['EDICIÓN', 'Español'], ['Título', 'Uno & dos', 'One']]]);
});

test('rechaza lo que no es un documento de Word', () => {
  assert.throws(() => tablasDeDocx(Buffer.from('hola, esto no es un zip')), /no es un documento de Word/);
  assert.throws(() => tablasDeDocx(zip('otro/archivo.xml', '<a/>')), /no es un documento de Word/);
});
