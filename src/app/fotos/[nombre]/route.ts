import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { carpetaFotos } from '../../../lib/panel/fotos';

export async function GET(_: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const { nombre } = await params;
  // Solo nombres como los que genera el panel: así no se puede salir de la carpeta.
  if (!/^[0-9a-f-]{36}\.(jpg|png)$/.test(nombre)) return new Response('No existe', { status: 404 });
  try {
    const bytes = await readFile(path.join(carpetaFotos(), nombre));
    return new Response(new Uint8Array(bytes), {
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
