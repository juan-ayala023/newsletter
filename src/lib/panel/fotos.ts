// Fotos subidas desde el panel. Quedan en datos/fotos, con tope por foto y en total.
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { carpetaDatos } from './almacen';
import { clienteBlob, enNube } from './nube';

const MAXIMO_FOTO = 3 * 1024 * 1024;
const MAXIMO_TOTAL = 500 * 1024 * 1024;
const MAXIMO_TOTAL_PRUEBA = 100 * 1024 * 1024; // el almacén de prueba es pequeño

export const carpetaFotos = () => path.join(carpetaDatos(), 'fotos');

/** Solo JPG y PNG: son los que se ven en los programas de correo. */
export async function guardarFoto(archivo: File) {
  if (archivo.size > MAXIMO_FOTO) throw new Error('La foto pesa más de 3 MB.');
  const bytes = Buffer.from(await archivo.arrayBuffer());
  const tipo = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg'
    : bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? 'png' : null;
  if (!tipo) throw new Error('La foto debe ser JPG o PNG.');

  const nombre = `${randomUUID()}.${tipo}`;
  if (enNube()) {
    const { list, put } = await clienteBlob();
    const { blobs } = await list({ prefix: 'fotos/' });
    if (blobs.reduce((suma, b) => suma + b.size, bytes.length) > MAXIMO_TOTAL_PRUEBA) throw new Error('Las fotos de prueba llegaron a su tope. Avisa a soporte.');
    await put(`fotos/${nombre}`, bytes, { access: 'private', contentType: tipo === 'png' ? 'image/png' : 'image/jpeg' });
    return `/fotos/${nombre}`;
  }

  await mkdir(carpetaFotos(), { recursive: true });
  let total = 0;
  for (const nombre of await readdir(carpetaFotos())) total += (await stat(path.join(carpetaFotos(), nombre))).size;
  if (total + bytes.length > MAXIMO_TOTAL) throw new Error('La carpeta de fotos llegó a su tope. Avisa a soporte.');

  await writeFile(path.join(carpetaFotos(), nombre), bytes);
  return `/fotos/${nombre}`;
}
