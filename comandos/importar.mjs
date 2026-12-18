// Prueba de Watson sin Google: importa una plantilla .docx a una edición en borrador.
// Uso: npm run importar -- "ruta/al/documento.docx"
import { cambiarEdicion, guardarEdicionNueva, leerEdiciones } from '../src/lib/panel/almacen.ts';
import { edicionVacia, importarBorrador } from '../src/lib/panel/reglas.ts';
import { leerPlantilla } from '../src/lib/watson/plantilla.ts';
import { tablasDeDocx } from '../pruebas/docx.mjs';

const borrador = leerPlantilla(tablasDeDocx(process.argv[2]));
for (const aviso of borrador.avisos) console.log(`  ! ${aviso}`);
if (borrador.numero === null || !borrador.fecha) {
  console.error('Sin número o fecha de edición no se importa nada.');
  process.exit(1);
}
if (!(await leerEdiciones()).some((e) => e.number === borrador.numero))
  await guardarEdicionNueva(edicionVacia(borrador.numero, borrador.fecha));
let nuevas = 0;
await cambiarEdicion(borrador.numero, (edicion) => { nuevas = importarBorrador(edicion, borrador); });
console.log(`Edición ${borrador.numero}: ${nuevas} historias nuevas, en borrador.`);
if (process.env.DB_SERVIDOR) await (await import('../src/lib/panel/almacen-sql.ts')).cerrar();
