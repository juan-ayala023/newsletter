// Prepara una foto en el navegador antes de subirla, para no depender de nada en el servidor:
// lee JPG, PNG, WebP y HEIC (fotos de iPhone), la deja derecha, la reduce a 2000 px y la
// guarda como JPG. Al volver a dibujarla se pierden los datos ocultos de la foto (ubicación).
const LADO_MAXIMO = 2000;
const PESO_MAXIMO = 2.5 * 1024 * 1024; // el servidor acepta hasta 3 MB

async function leerHeic(archivo: File) {
  const { heicTo } = await import('heic-to/next');
  return heicTo({ blob: archivo, type: 'bitmap' });
}

async function abrir(archivo: File): Promise<ImageBitmap> {
  const parecidoHeic = /\.hei[cf]$/i.test(archivo.name) || /hei[cf]/i.test(archivo.type);
  if (parecidoHeic) return leerHeic(archivo);
  try {
    return await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  } catch {
    // Algunos teléfonos entregan HEIC sin tipo ni extensión.
    try { return await leerHeic(archivo); } catch { throw new Error('No se pudo leer esa imagen. Usa una foto JPG, PNG o HEIC.'); }
  }
}

const aJpg = (lienzo: HTMLCanvasElement, calidad: number) =>
  new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/jpeg', calidad));

export async function prepararFoto(archivo: File): Promise<File> {
  const imagen = await abrir(archivo);
  let escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.max(1, Math.round(imagen.width * escala));
    lienzo.height = Math.max(1, Math.round(imagen.height * escala));
    const contexto = lienzo.getContext('2d')!;
    contexto.fillStyle = '#ffffff'; // un PNG con fondo transparente queda sobre blanco
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    for (const calidad of [0.86, 0.72, 0.58]) {
      const resultado = await aJpg(lienzo, calidad);
      if (resultado && resultado.size <= PESO_MAXIMO) {
        imagen.close();
        return new File([resultado], `${archivo.name.replace(/\.[^.]+$/, '') || 'foto'}.jpg`, { type: 'image/jpeg' });
      }
    }
    escala *= 0.75;
  }
  imagen.close();
  throw new Error('La foto es demasiado grande y no se pudo reducir.');
}
