// Guardado del panel. Con DB_SERVIDOR definido va a SQL Server (almacen-sql.ts);
// sin él, a archivos JSON dentro de datos/ (nunca va a git), para trabajar sin base.
// Sin importaciones de Next para poder usarlo también desde los comandos de Node.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Edicion } from '../edicion';
import { clienteBlob, enNube, leerNube, modificarNube, usuariosDePrueba } from './nube.ts';

const enBase = () => Boolean(process.env.DB_SERVIDOR);
const base = () => import('./almacen-sql.ts');

export type Estado = 'borrador' | 'en_revision' | 'aprobada';
export type EdicionGuardada = Edicion & {
  status: Estado;
  publishAt: string | null;
  approvedBy?: string;
  approvedAt?: string;
};
export type Rol = 'editor' | 'aprobador';
export type Usuario = { email: string; name: string; role: Rol; hash: string; active: boolean };
export type Sesion = { tokenHash: string; email: string; expires: string };
export type Voto = { edition: number; section: string; value: number; lang: 'es' | 'en'; at: string };

export const carpetaDatos = () => path.resolve(/*turbopackIgnore: true*/ process.env.DATOS_DIR || 'datos');

async function leer<T>(nombre: string, inicial: () => Promise<T>): Promise<T> {
  if (enNube()) return leerNube(await clienteBlob(), nombre, inicial);
  try {
    return JSON.parse(await readFile(/*turbopackIgnore: true*/ path.join(carpetaDatos(), nombre), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return inicial();
  }
}

async function escribir(nombre: string, datos: unknown) {
  await mkdir(carpetaDatos(), { recursive: true });
  const destino = path.join(carpetaDatos(), nombre);
  const temporal = `${destino}.${randomUUID()}.tmp`;
  await writeFile(temporal, JSON.stringify(datos, null, 2));
  await rename(temporal, destino); // o queda completo o queda el anterior
}

// Los cambios se hacen de uno en uno para que dos guardados no se pisen.
let fila: Promise<unknown> = Promise.resolve();
function enFila<T>(tarea: () => Promise<T>): Promise<T> {
  const resultado = fila.then(tarea);
  fila = resultado.catch(() => {});
  return resultado;
}

function modificar<T>(nombre: string, inicial: () => Promise<T>, cambiar: (datos: T) => T) {
  return enFila(async () => {
    if (enNube()) return modificarNube(await clienteBlob(), nombre, inicial, cambiar);
    const datos = cambiar(await leer(nombre, inicial));
    await escribir(nombre, datos);
    return datos;
  });
}

// La primera vez se parte de las ediciones de ejemplo, ya publicadas.
async function semillas(): Promise<EdicionGuardada[]> {
  return Promise.all([80, 81, 82].map(async (numero) => {
    const edicion: Edicion = JSON.parse(await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), 'datos-semilla', `edicion-0${numero}.json`), 'utf8'));
    return { ...edicion, status: 'aprobada' as const, publishAt: `${edicion.date}T18:00:00.000Z` };
  }));
}

export const leerEdiciones = async () => (enBase() ? (await base()).leerEdiciones() : leer('ediciones.json', semillas));
/** Las ediciones de ejemplo, para cargarlas en la base de pruebas. */
export const edicionesDeEjemplo = semillas;

export async function guardarEdicionNueva(nueva: EdicionGuardada) {
  if (enBase()) return (await base()).guardarEdicionNueva(nueva);
  await modificar('ediciones.json', semillas, (lista) => {
    if (lista.some((e) => e.number === nueva.number)) throw new Error(`La edición ${nueva.number} ya existe.`);
    return [...lista, nueva];
  });
}

/** Aplica `cambiar` sobre la versión más reciente de la edición. */
export async function cambiarEdicion(numero: number, cambiar: (edicion: EdicionGuardada) => void) {
  if (enBase()) return (await base()).cambiarEdicion(numero, cambiar);
  await modificar('ediciones.json', semillas, (lista) => {
    const edicion = lista.find((e) => e.number === numero);
    if (!edicion) throw new Error(`La edición ${numero} no existe.`);
    cambiar(edicion);
    return lista;
  });
}

const ninguno = async () => [];

export const leerUsuarios = async () => (enBase() ? (await base()).leerUsuarios() : enNube() ? usuariosDePrueba() : leer<Usuario[]>('usuarios.json', ninguno));
export const guardarUsuario = async (usuario: Usuario) => {
  if (enBase()) return (await base()).guardarUsuario(usuario);
  await modificar<Usuario[]>('usuarios.json', ninguno, (lista) => [...lista.filter((u) => u.email !== usuario.email), usuario]);
};

export const leerSesiones = async () => (enBase() ? (await base()).leerSesiones() : leer<Sesion[]>('sesiones.json', ninguno));
export const cambiarSesiones = async (cambiar: (lista: Sesion[]) => Sesion[]) => {
  if (enBase()) return (await base()).cambiarSesiones(cambiar);
  await modificar<Sesion[]>('sesiones.json', ninguno, (lista) => cambiar(lista.filter((s) => Date.parse(s.expires) > Date.now())));
};

const MAXIMO_VOTOS = 20000; // tope para que el archivo no crezca sin fin
export const agregarVoto = async (voto: Voto) => {
  if (enBase()) return (await base()).agregarVoto(voto);
  await modificar<Voto[]>('votos.json', ninguno, (lista) => [...lista, voto].slice(-MAXIMO_VOTOS));
};
