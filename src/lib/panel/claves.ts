// Claves y sesiones: scrypt de Node, sin dependencias.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function hashClave(clave: string) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString('base64')}$${scryptSync(clave, sal, 64).toString('base64')}`;
}

export function claveCorrecta(clave: string, hash: string) {
  const [tipo, sal, esperado] = hash.split('$');
  if (tipo !== 'scrypt' || !sal || !esperado) return false;
  const guardado = Buffer.from(esperado, 'base64');
  const calculado = scryptSync(clave, Buffer.from(sal, 'base64'), guardado.length);
  return timingSafeEqual(guardado, calculado);
}

export const nuevoToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const claveAleatoria = () => randomBytes(12).toString('base64url');
