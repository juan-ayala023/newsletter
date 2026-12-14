import assert from 'node:assert/strict';
import test from 'node:test';
import { tablasDeGoogleDoc } from '../src/lib/watson/google-doc.ts';
import { leerPlantilla } from '../src/lib/watson/plantilla.ts';

const noticia = (rotulo, { estado = 'Aprobado', titulo = ['Un recreo', 'A Recess'], video = '', enlace = '', resumen = ['Resumen', 'Summary'] } = {}) => [
  [rotulo, 'Español', 'English'], ['Estado', estado], ['Título', ...titulo], ['Resumen (2 o 3 frases)', ...resumen],
  ['Texto completo', '', ''], ['Videos (enlaces de Vimeo)', video], ['Enlace del botón (opcional)', enlace], ['¿Destacar en portada? (Sí / No)', 'Sí'],
];
const edicion = (fecha) => [['EDICIÓN', 'Español', 'English'], ['Número', '89'], ['Fecha de publicación', fecha], ['En breve 1 (opcional)', 'Uno', 'One']];

test('lee los datos de la edición y las noticias aprobadas', () => {
  const b = leerPlantilla([edicion('14 de enero de 2027'), noticia('EDITORIAL · 1'),
    noticia('HIGH SCHOOL · 1', { video: 'https://vimeo.com/123456' })]);
  assert.equal(b.numero, 89);
  assert.equal(b.fecha, '2027-01-14');
  assert.deepEqual(b.noticias.map((n) => [n.seccion, n.bloque, n.n]), [['editorial', 'lead', 1], ['high-school', 'watch', 2]]);
  assert.deepEqual(b.noticias[1].videos, ['123456']);
  assert.deepEqual(b.noticias.map((n) => n.slug), ['a-recess', 'a-recess-2']);
  assert.equal(b.noticias[0].destacada, true);
});

test('ignora el ejemplo, las tablas vacías y lo que no está aprobado', () => {
  const b = leerPlantilla([edicion('2027-01-14'), noticia('EJEMPLO'),
    noticia('ASOPAF · 1', { estado: '', titulo: ['', ''] }), noticia('ASOPAF · 2', { estado: 'Borrador' })]);
  assert.equal(b.noticias.length, 0);
  assert.ok(b.avisos.some((a) => a.includes('no dice «Aprobado»')));
});

test('avisa de traducciones que faltan, claves de acceso y enlaces raros', () => {
  const b = leerPlantilla([edicion('31/02/2027'),
    noticia('MIDDLE SCHOOL · 1', { titulo: ['Charla', ''], resumen: ['Passcode: 1234', 'x'], enlace: 'javascript:alert(1)' })]);
  assert.equal(b.fecha, null);
  assert.equal(b.noticias[0].enlace, '');
  for (const parte of ['título en inglés', 'clave de acceso', 'no empieza por http', 'fecha de publicación'])
    assert.ok(b.avisos.some((a) => a.includes(parte)), parte);
});

test('convierte las tablas de Google Docs, incluidos los enlaces escondidos', () => {
  const celda = (content, url) => ({ content: [{ paragraph: { elements: [{ textRun: { content, textStyle: url ? { link: { url } } : {} } }] } }] });
  const tablas = tablasDeGoogleDoc({ body: { content: [{ paragraph: {} }, { table: { tableRows: [
    { tableCells: [celda('Videos\n'), celda('ver video\n', 'https://vimeo.com/99')] }] } }] } });
  assert.deepEqual(tablas, [[['Videos', 'https://vimeo.com/99']]]);
});
