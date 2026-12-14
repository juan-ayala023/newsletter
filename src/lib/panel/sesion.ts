// Sesión del panel. Solo para el servidor de Next.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { buscarEdicion, cualquierEdicion, type Edicion } from '../edicion';
import { cambiarSesiones, leerSesiones, leerUsuarios, type Usuario } from './almacen';
import { claveCorrecta, hashClave, hashToken, nuevoToken } from './claves';

const COOKIE = 'sesion';
const HORAS = 12;
const INTENTOS = 5;
const ESPERA = 15 * 60_000;
const fallos = new Map<string, { veces: number; hasta: number }>();
const sinUsuario = hashClave(nuevoToken()); // para que un correo inexistente tarde lo mismo

export async function usuarioActual(): Promise<Usuario | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const hash = hashToken(token);
  const sesion = (await leerSesiones()).find((s) => s.tokenHash === hash && Date.parse(s.expires) > Date.now());
  if (!sesion) return null;
  return (await leerUsuarios()).find((u) => u.email === sesion.email && u.active) ?? null;
}

export async function exigirUsuario() {
  return (await usuarioActual()) ?? redirect('/panel/ingresar/');
}

/** Devuelve el mensaje de error, o null si entró. */
export async function ingresar(correo: string, clave: string): Promise<string | null> {
  const email = correo.trim().toLowerCase();
  const previo = fallos.get(email);
  if (previo && previo.veces >= INTENTOS && previo.hasta > Date.now()) return 'Demasiados intentos. Espera 15 minutos.';

  const usuario = (await leerUsuarios()).find((u) => u.email === email && u.active);
  const coincide = claveCorrecta(clave.slice(0, 200), usuario?.hash ?? sinUsuario);
  if (!usuario || !coincide) {
    if (fallos.size > 1000) fallos.clear();
    const veces = previo && previo.hasta > Date.now() ? previo.veces + 1 : 1;
    fallos.set(email, { veces, hasta: Date.now() + ESPERA });
    return 'Correo o clave incorrectos.';
  }
  fallos.delete(email);

  const token = nuevoToken();
  const expires = new Date(Date.now() + HORAS * 3600_000);
  await cambiarSesiones((lista) => [...lista, { tokenHash: hashToken(token), email, expires: expires.toISOString() }]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/', expires,
    secure: process.env.COOKIE_SEGURA !== 'false',
  });
  return null;
}

export async function salir() {
  const almacen = await cookies();
  const token = almacen.get(COOKIE)?.value;
  if (token) await cambiarSesiones((lista) => lista.filter((s) => s.tokenHash !== hashToken(token)));
  almacen.delete(COOKIE);
}

/** La edición publicada; con sesión, también los borradores (marcados como vista previa). */
export async function edicionParaVer(numero: number): Promise<(Edicion & { preview?: boolean }) | undefined> {
  const publica = await buscarEdicion(numero);
  if (publica) return publica;
  if (!(await usuarioActual())) return undefined;
  const borrador = await cualquierEdicion(numero);
  return borrador && { ...borrador, preview: true };
}
