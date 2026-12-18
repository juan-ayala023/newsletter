// Panel de prueba en Vercel: los datos y las fotos van a un almacén Blob privado.
// Solo se usa si hay un Blob conectado y no hay base de datos. No es para el sitio final.
import { claveAleatoria, hashClave } from './claves.ts';
import type { Usuario } from './almacen.ts';

export const enNube = () => !process.env.DB_SERVIDOR && Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export const clienteBlob = () => import('@vercel/blob');
export type ClienteBlob = Pick<Awaited<ReturnType<typeof clienteBlob>>, 'get' | 'put'>;

async function leerConVersion(cliente: ClienteBlob, ruta: string) {
  const r = await cliente.get(ruta, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return { datos: JSON.parse(await new Response(r.stream).text()), version: r.blob.etag };
}

export async function leerNube<T>(cliente: ClienteBlob, nombre: string, inicial: () => Promise<T>): Promise<T> {
  return (await leerConVersion(cliente, `datos/${nombre}`))?.datos ?? inicial();
}

/** Lee, cambia y guarda. Si otra persona guardó en medio, vuelve a empezar sobre lo nuevo. */
export async function modificarNube<T>(cliente: ClienteBlob, nombre: string, inicial: () => Promise<T>, cambiar: (datos: T) => T) {
  const ruta = `datos/${nombre}`;
  for (let intento = 1; ; intento++) {
    const actual = await leerConVersion(cliente, ruta);
    const datos = cambiar(actual ? actual.datos : await inicial());
    try {
      await cliente.put(ruta, JSON.stringify(datos), {
        access: 'private', contentType: 'application/json',
        ...(actual ? { allowOverwrite: true, ifMatch: actual.version } : { allowOverwrite: false }),
      });
      return datos;
    } catch (error) {
      if (intento >= 5) throw error;
    }
  }
}

// Las dos cuentas de prueba salen de la variable CLAVE_PRUEBA (mínimo 10 caracteres); no se guardan.
let hashDePrueba: { clave: string; hash: string } | undefined;
export function usuariosDePrueba(): Usuario[] {
  const clave = process.env.CLAVE_PRUEBA ?? '';
  if (clave.length < 10) return [];
  if (hashDePrueba?.clave !== clave) hashDePrueba = { clave, hash: hashClave(clave || claveAleatoria()) };
  const { hash } = hashDePrueba;
  return [
    { email: 'editor@ejemplo.com', name: 'Editor de prueba', role: 'editor', hash, active: true },
    { email: 'aprueba@ejemplo.com', name: 'Aprobador de prueba', role: 'aprobador', hash, active: true },
  ];
}
