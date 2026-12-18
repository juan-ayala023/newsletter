import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerNube, modificarNube, usuariosDePrueba } from '../src/lib/panel/nube.ts';

// Imita el Blob: versiones (etag) y rechazo si cambió entre la lectura y el guardado.
function almacenFalso() {
  const datos = new Map();
  return {
    datos,
    async get(ruta) {
      const x = datos.get(ruta);
      // Como el Blob real con archivos grandes: la versión de la descarga no sirve para guardar.
      return x ? { statusCode: 200, stream: new Response(x.cuerpo).body, blob: { etag: `W/${x.version}` } } : null;
    },
    async head(ruta) {
      const x = datos.get(ruta);
      if (!x) throw new Error('The requested blob does not exist');
      return { etag: String(x.version) };
    },
    async put(ruta, cuerpo, o) {
      const x = datos.get(ruta);
      if (x && (!o.allowOverwrite || o.ifMatch !== String(x.version))) throw new Error('conflicto');
      datos.set(ruta, { cuerpo, version: (x?.version ?? 0) + 1 });
    },
  };
}

test('el panel de prueba no pierde un guardado simultáneo', async () => {
  const blob = almacenFalso();
  const vacio = async () => [];
  await Promise.all(['a', 'b', 'c'].map((v) => modificarNube(blob, 'x.json', vacio, (l) => [...l, v])));
  assert.deepEqual((await leerNube(blob, 'x.json', vacio)).sort(), ['a', 'b', 'c']);
});

test('las cuentas de prueba solo existen con una clave larga', () => {
  delete process.env.CLAVE_PRUEBA;
  assert.equal(usuariosDePrueba().length, 0);
  process.env.CLAVE_PRUEBA = 'corta';
  assert.equal(usuariosDePrueba().length, 0);
  process.env.CLAVE_PRUEBA = 'una-clave-larga';
  assert.deepEqual(usuariosDePrueba().map((u) => u.role), ['editor', 'aprobador']);
});
