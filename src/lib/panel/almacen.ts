// Guardado provisional en archivos JSON dentro de datos/ (nunca va a git), mientras
// TI crea las tablas. Al pasar a SQL Server solo se reemplaza este archivo.
// Sin importaciones de Next para poder usarlo también desde los comandos de Node.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Edicion } from '../edicion';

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

export const leerEdiciones = () => leer('ediciones.json', semillas);

export async function guardarEdicionNueva(nueva: EdicionGuardada) {
  await modificar('ediciones.json', semillas, (lista) => {
    if (lista.some((e) => e.number === nueva.number)) throw new Error(`La edición ${nueva.number} ya existe.`);
    return [...lista, nueva];
  });
}

/** Aplica `cambiar` sobre la versión más reciente de la edición. */
export async function cambiarEdicion(numero: number, cambiar: (edicion: EdicionGuardada) => void) {
  await modificar('ediciones.json', semillas, (lista) => {
    const edicion = lista.find((e) => e.number === numero);
    if (!edicion) throw new Error(`La edición ${numero} no existe.`);
    cambiar(edicion);
    return lista;
  });
}

const ninguno = async () => [];

export const leerUsuarios = () => leer<Usuario[]>('usuarios.json', ninguno);
export const guardarUsuario = (usuario: Usuario) =>
  modificar<Usuario[]>('usuarios.json', ninguno, (lista) => [...lista.filter((u) => u.email !== usuario.email), usuario]);

export const leerSesiones = () => leer<Sesion[]>('sesiones.json', ninguno);
export const cambiarSesiones = (cambiar: (lista: Sesion[]) => Sesion[]) =>
  modificar<Sesion[]>('sesiones.json', ninguno, (lista) => cambiar(lista.filter((s) => Date.parse(s.expires) > Date.now())));

const MAXIMO_VOTOS = 20000; // tope para que el archivo no crezca sin fin
export const agregarVoto = (voto: Voto) =>
  modificar<Voto[]>('votos.json', ninguno, (lista) => [...lista, voto].slice(-MAXIMO_VOTOS));
