import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claveCorrecta, hashClave } from '../src/lib/panel/claves.ts';
import { alEditar, desdeBogota, edicionVacia, horaBogota, importarBorrador, pendientes, publicada } from '../src/lib/panel/reglas.ts';
import { leerPlantilla } from '../src/lib/watson/plantilla.ts';

const aprobada = (publishAt) => ({ ...edicionVacia(90, '2027-01-14'), status: 'aprobada', publishAt });
const antes = Date.parse('2027-01-14T17:00:00Z');
const despues = Date.parse('2027-01-14T19:00:00Z');

test('se publica sola cuando llega la hora, y solo si está aprobada', () => {
  const e = aprobada(desdeBogota('2027-01-14T13:00'));
  assert.equal(e.publishAt, '2027-01-14T18:00:00.000Z');
  assert.equal(horaBogota(e.publishAt), '2027-01-14T13:00');
  assert.equal(publicada(e, antes), false);
  assert.equal(publicada(e, despues), true);
  assert.equal(publicada({ ...e, status: 'en_revision' }, despues), false);
});

test('quien solo edita no cambia lo publicado, y lo programado vuelve a revisión', () => {
  assert.throws(() => alEditar(aprobada('2027-01-14T18:00:00Z'), 'editor', despues), /publicada/);
  const programada = aprobada('2027-01-14T18:00:00Z');
  alEditar(programada, 'editor', antes);
  assert.equal(programada.status, 'en_revision');
  assert.equal(programada.publishAt, null);
  const corregida = aprobada('2027-01-14T18:00:00Z');
  alEditar(corregida, 'aprobador', despues);
  assert.equal(corregida.status, 'aprobada');
});

const tablas = [
  [['EDICIÓN'], ['Número', '90'], ['Fecha', '14 de enero de 2027']],
  [['Early Years · 1'], ['Estado', 'Aprobado'], ['Título', 'Hola', 'Hello'], ['Resumen', 'Uno', 'One']],
];

test('importar no duplica ni pisa lo editado a mano', () => {
  const e = edicionVacia(90, '2027-01-14');
  assert.equal(importarBorrador(e, leerPlantilla(tablas)), 1);
  e.stories[0].title.es = 'Editado';
  assert.equal(importarBorrador(e, leerPlantilla(tablas)), 0);
  assert.equal(e.stories[0].title.es, 'Editado');
  assert.deepEqual(pendientes(e), []);
  assert.throws(() => importarBorrador({ ...e, status: 'aprobada' }, leerPlantilla(tablas)), /aprobada/);
});

test('no se aprueba con un idioma incompleto', () => {
  const e = edicionVacia(90, '2027-01-14');
  importarBorrador(e, leerPlantilla(tablas));
  e.stories[0].excerpt.en = '';
  assert.equal(pendientes(e).length, 1);
});

test('las claves se guardan con hash', () => {
  const hash = hashClave('secreta');
  assert.ok(!hash.includes('secreta'));
  assert.ok(claveCorrecta('secreta', hash));
  assert.ok(!claveCorrecta('otra', hash));
});
