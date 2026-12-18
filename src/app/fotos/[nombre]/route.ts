import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { carpetaFotos } from '../../../lib/panel/fotos';
import { clienteBlob, enNube } from '../../../lib/panel/nube';

async function leerFoto(nombre: string) {
  if (!enNube()) return new Uint8Array(await readFile(path.join(carpetaFotos(), nombre)));
  const r = await (await clienteBlob()).get(`fotos/${nombre}`, { access: 'private' });
  if (!r || r.statusCode !== 200) throw new Error('No existe');
  return new Uint8Array(await new Response(r.stream).arrayBuffer());
}

export async function GET(_: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const { nombre } = await params;
  // Solo nombres como los que genera el panel: así no se puede salir de la carpeta.
  if (!/^[0-9a-f-]{36}\.(jpg|png)$/.test(nombre)) return new Response('No existe', { status: 404 });
  try {
    return new Response(await leerFoto(nombre), {
      headers: {
        'content-type': nombre.endsWith('png') ? 'image/png' : 'image/jpeg',
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch {
    return new Response('No existe', { status: 404 });
  }
}
