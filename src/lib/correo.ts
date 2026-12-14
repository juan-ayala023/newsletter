// Correo de una edición, en HTML para Constant Contact o School Messenger.
// Se arma con bloques según la guía de estilo del colegio; el orden y lo que va
// en cada bloque se puede cambiar (lo hará el panel). No envía nada.
// Reglas de correo: tablas, estilos en línea e imágenes PNG/JPG con dirección completa.
import { dosCifras, fechaLarga, noticiasDe, rutaEdicion, rutaNoticia, type Edicion, type Idioma, type Noticia } from './edicion';
import { nombresSeccion, textos } from './textos';

export type Bloque =
  | { tipo: 'principal'; noticia: Noticia }
  | { tipo: 'franja'; noticia: Noticia }
  | { tipo: 'tarjetas'; noticias: Noticia[] }
  | { tipo: 'filas'; noticias: Noticia[] }
  | { tipo: 'evento' };

const AZUL = '#004990';
const DORADO = '#C88A12';
const GRIS = '#6D6E71';
const FUENTE = "font-family:Roboto,Arial,Helvetica,sans-serif;";
const colores: Record<string, string> = {
  'early-years': '#F37021', 'elementary-school': '#00AEEF', 'columbus-life': '#00AEEF', 'middle-school': '#8E278F',
  'asopaf': '#8E278F', 'high-school': '#EC008C', 'administration': '#EC008C', 'tcs-foundation': '#92C83E',
};
const redes = [
  ['instagram', '@thecolumbusschool', 'https://www.instagram.com/thecolumbusschool'],
  ['facebook', '@thecolumbusschool', 'https://www.facebook.com/thecolumbusschool'],
  ['tiktok', 'thecolumbus.school', 'https://www.tiktok.com/@thecolumbus.school'],
  ['spotify', 'thecolumbus.school', 'https://open.spotify.com/show/40Myk5Ly5iv80mr5ediFJH'],
];
const rotulos = {
  es: { boton: 'ENGLISH VERSION', leer: 'Leer más', ver: 'Ver video', completa: 'Ver la edición completa' },
  en: { boton: 'VERSIÓN EN ESPAÑOL', leer: 'Read more', ver: 'Watch video', completa: 'View full issue' },
};

const escapar = (texto: string) => texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function bloquesPorDefecto(edicion: Edicion): Bloque[] {
  const bloques: Bloque[] = [
    ...noticiasDe(edicion, 'lead').map((noticia) => ({ tipo: 'principal' as const, noticia })),
    ...noticiasDe(edicion, 'watch').map((noticia) => ({ tipo: 'franja' as const, noticia })),
    { tipo: 'tarjetas', noticias: noticiasDe(edicion, 'around') },
    { tipo: 'evento' },
    { tipo: 'filas', noticias: noticiasDe(edicion, 'community') },
  ];
  return bloques.filter((bloque) => !('noticias' in bloque) || bloque.noticias.length > 0);
}

/** `base` es la dirección pública del sitio; vacía solo para la vista previa local. */
export function correoHtml(edicion: Edicion, idioma: Idioma, base: string, bloques = bloquesPorDefecto(edicion)) {
  const t = textos[idioma];
  const r = rotulos[idioma];
  const otro: Idioma = idioma === 'es' ? 'en' : 'es';
  const url = (ruta: string) => (ruta.startsWith('http') ? ruta : `${base}${ruta}`);

  const tabla = (contenido: string, extra = '') =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${extra}>${contenido}</table>`;
  const fila = (contenido: string, estilo = '', fondo = '') =>
    `<tr><td${fondo ? ` bgcolor="${fondo}"` : ''} style="${estilo}">${contenido}</td></tr>`;
  const parrafo = (texto: string, color = GRIS, alineado = 'left') =>
    `<p style="${FUENTE}font-size:14px;line-height:21px;color:${color};margin:8px 0 14px;text-align:${alineado};">${escapar(texto)}</p>`;
  const boton = (texto: string, enlace: string, color: string) =>
    `<a href="${escapar(enlace)}" style="${FUENTE}display:inline-block;background:${color};color:#ffffff;font-size:13px;font-weight:bold;text-decoration:none;padding:11px 24px;border-radius:999px;">${escapar(texto)}</a>`;

  // Foto de la noticia; si todavía no hay archivo, un recuadro con su descripción.
  const imagen = (noticia: Noticia, ancho: number, alto: number) => {
    const etiqueta = noticia.media.label[idioma];
    const enlace = url(rutaNoticia(idioma, edicion.number, noticia.slug));
    const dentro = noticia.media.image
      ? `<img src="${escapar(url(noticia.media.image))}" width="${ancho}" alt="${escapar(etiqueta)}" style="display:block;width:100%;height:auto;border:0;border-radius:12px;">`
      : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td height="${alto}" align="center" bgcolor="#E5EDF4" style="${FUENTE}font-size:11px;color:${GRIS};border-radius:12px;padding:0 10px;">${escapar(etiqueta)}</td></tr></table>`;
    return `<a href="${escapar(enlace)}" style="text-decoration:none;">${dentro}</a>`;
  };

  const texto = (noticia: Noticia, tamano: number, colorTitulo: string, colorTexto = GRIS, alineado = 'left') => {
    const color = colores[noticia.section] ?? DORADO;
    const enlace = url(rutaNoticia(idioma, edicion.number, noticia.slug));
    return `<p style="${FUENTE}font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${colorTexto === GRIS ? AZUL : '#ffffff'};margin:0 0 6px;text-align:${alineado};">${dosCifras(noticia.n)} · ${escapar(nombresSeccion[noticia.section][idioma])}</p>
<h2 style="${FUENTE}font-size:${tamano}px;line-height:${Math.round(tamano * 1.15)}px;color:${colorTitulo};margin:0;text-align:${alineado};">${escapar(noticia.title[idioma])}</h2>
${parrafo(noticia.excerpt[idioma], colorTexto, alineado)}
<div style="text-align:${alineado};">${boton(noticia.media.type === 'video' ? r.ver : r.leer, enlace, color)}</div>`;
  };

  const dos = (izquierda: string, derecha: string, anchoIzq = 50) => tabla(`<tr>
<td class="col" width="${anchoIzq}%" valign="top" style="padding:0 8px;">${izquierda}</td>
<td class="col" width="${100 - anchoIzq}%" valign="top" style="padding:0 8px;">${derecha}</td></tr>`);

  const pintar = (bloque: Bloque) => {
    switch (bloque.tipo) {
      case 'principal':
        return fila(imagen(bloque.noticia, 552, 300) + `<div style="padding-top:16px;">${texto(bloque.noticia, 28, AZUL)}</div>`, 'padding:24px;');
      case 'franja':
        return fila(dos(
          texto(bloque.noticia, 22, colores[bloque.noticia.section] ?? '#ffffff', '#ffffff'),
          imagen(bloque.noticia, 225, 220), 58), 'padding:24px 16px;', AZUL);
      case 'tarjetas': {
        const parejas = [];
        for (let i = 0; i < bloque.noticias.length; i += 2) {
          const [a, b] = bloque.noticias.slice(i, i + 2);
          const tarjeta = (n?: Noticia) => (n ? `${imagen(n, 268, 170)}<div style="padding:14px 4px 22px;">${texto(n, 18, AZUL)}</div>` : '');
          parejas.push(dos(tarjeta(a), tarjeta(b)));
        }
        return fila(parejas.join(''), 'padding:24px 16px 4px;', '#E8EEFF');
      }
      case 'filas':
        return bloque.noticias.map((noticia, i) => {
          const foto = imagen(noticia, 230, 160);
          const cuerpo = texto(noticia, 18, AZUL);
          return fila(i % 2 ? dos(foto, cuerpo, 42) : dos(cuerpo, foto, 58), 'padding:20px 16px;', i % 2 ? '#F9F3E7' : '#ffffff');
        }).join('');
      case 'evento': {
        const evento = edicion.event;
        if (!evento) return '';
        const caja = `<p style="${FUENTE}font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${AZUL};margin:0 0 6px;">${escapar(evento.kicker[idioma])}</p>
<h2 style="${FUENTE}font-size:26px;line-height:30px;color:${AZUL};margin:0;">${escapar(evento.title[idioma])}</h2>
<p style="${FUENTE}font-size:15px;font-weight:bold;color:${AZUL};margin:8px 0 0;">${escapar(evento.time[idioma])}</p>
${parrafo(evento.text[idioma], GRIS, 'center')}${boton(evento.cta[idioma], evento.url, DORADO)}`;
        return fila(tabla(fila(caja, `border:2px solid ${DORADO};border-radius:14px;padding:24px;text-align:center;`)), 'padding:24px;');
      }
    }
  };

  const enlaceEdicion = url(rutaEdicion(idioma, edicion.number));
  const encabezado =
    fila('&nbsp;', 'font-size:1px;line-height:10px;height:10px;', DORADO) +
    fila(dos(
      `<img src="${url('/correo/encabezado.png')}" width="240" alt="${escapar(t.marca)} · 80 Years" style="display:block;width:240px;max-width:100%;height:auto;border:0;">`,
      `<p style="${FUENTE}font-size:13px;line-height:18px;font-weight:bold;color:#ffffff;text-align:right;margin:0 0 10px;">${escapar(fechaLarga(edicion.date, idioma))}<br>${escapar(t.edicion)} ${edicion.number}</p>
<div style="text-align:right;">${boton(r.boton, url(rutaEdicion(otro, edicion.number)), DORADO)}</div>`, 55), 'padding:22px 16px 6px;', AZUL) +
    fila(`<h1 style="${FUENTE}font-size:52px;line-height:60px;font-weight:300;color:#ffffff;margin:0;">Newsletter</h1>
<p style="${FUENTE}font-size:13px;color:#ffffff;margin:4px 0 0;">${escapar(t.titulo)} ${escapar(t.tituloAcento)} · ${escapar(edicion.tagline[idioma])}</p>`, 'padding:10px 24px 22px;text-align:center;', AZUL);

  const pie =
    fila(`<a href="${escapar(enlaceEdicion)}" style="${FUENTE}font-size:14px;font-weight:bold;color:${AZUL};">${escapar(r.completa)}</a>`, 'padding:20px;text-align:center;') +
    fila(`<img src="${url('/correo/pata.png')}" width="344" alt="${escapar(t.marca)} · 80 Years · To Relive, To Remember" style="display:block;margin:0 auto;width:344px;max-width:100%;height:auto;border:0;">`, 'padding:10px 20px 24px;') +
    fila(redes.map(([clave, usuario, enlace]) =>
      `<a href="${enlace}" style="${FUENTE}display:inline-block;color:#ffffff;font-size:12px;font-weight:bold;text-decoration:none;margin:4px 8px;"><img src="${url(`/correo/${clave}.png`)}" width="20" height="20" alt="${clave}" style="vertical-align:middle;border:0;margin-right:5px;">${usuario}</a>`).join(''),
      'padding:18px 10px;text-align:center;', AZUL);

  return `<!DOCTYPE html>
<html lang="${idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(`${t.titulo} ${t.tituloAcento} · ${t.edicion} ${edicion.number}`)}</title>
<style>@media (max-width:620px){.marco{width:100%!important}.col{display:block!important;width:100%!important;box-sizing:border-box;padding-bottom:14px!important}}</style>
</head>
<body style="margin:0;padding:0;background:#f1f3f6;">
<div style="display:none;max-height:0;overflow:hidden;">${escapar(edicion.brief.map((punto) => punto.text[idioma]).join(' '))}</div>
${tabla(`<tr><td align="center">
<table role="presentation" class="marco" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width:600px;max-width:600px;">
${encabezado}${bloques.map(pintar).join('')}${pie}
</table></td></tr>`)}
</body>
</html>`;
}
