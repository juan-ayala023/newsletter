// Carga las ediciones de ejemplo en la base de PRUEBAS (nunca en la real). Salta las que ya existan.
// Uso: npm run sembrar
import { edicionesDeEjemplo, guardarEdicionNueva, leerEdiciones } from '../src/lib/panel/almacen.ts';
import { cerrar } from '../src/lib/panel/almacen-sql.ts';

if (!process.env.DB_SERVIDOR || !/_dev$/i.test(process.env.DB_BASE ?? '')) {
  console.error('Solo funciona contra una base que termine en _dev (revisa DB_SERVIDOR y DB_BASE en .env.local).');
  process.exit(1);
}
const hay = new Set((await leerEdiciones()).map((e) => e.number));
for (const edicion of await edicionesDeEjemplo()) {
  if (hay.has(edicion.number)) console.log(`Edición ${edicion.number}: ya estaba`);
  else {
    await guardarEdicionNueva(edicion);
    console.log(`Edición ${edicion.number}: cargada`);
  }
}
await cerrar();
