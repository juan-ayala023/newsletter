// Crea un usuario del panel (o le cambia la clave) y muestra la clave una sola vez.
// Uso: npm run usuario -- correo "Nombre Apellido" aprobador|editor
import { guardarUsuario } from '../src/lib/panel/almacen.ts';
import { claveAleatoria, hashClave } from '../src/lib/panel/claves.ts';

const [correo, nombre, rol] = process.argv.slice(2);
if (!/^\S+@\S+\.\S+$/.test(correo ?? '') || !nombre || !['editor', 'aprobador'].includes(rol)) {
  console.error('Uso: npm run usuario -- correo "Nombre Apellido" aprobador|editor');
  process.exit(1);
}
const clave = claveAleatoria();
await guardarUsuario({ email: correo.toLowerCase(), name: nombre, role: rol, hash: hashClave(clave), active: true });
console.log(`Usuario guardado: ${correo} (${rol})\nClave (no se vuelve a mostrar): ${clave}`);
if (process.env.DB_SERVIDOR) await (await import('../src/lib/panel/almacen-sql.ts')).cerrar();
