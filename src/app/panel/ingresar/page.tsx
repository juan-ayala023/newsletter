import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Avisos } from '../../../componentes/panel/Campos';
import { usuarioActual } from '../../../lib/panel/sesion';
import { entrar } from '../acciones';

export const metadata: Metadata = { title: 'Ingresar' };

export default async function Ingresar({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await usuarioActual()) redirect('/panel/');
  const { error } = await searchParams;
  return (
    <section className="caja estrecha">
      <h1>Ingresar</h1>
      <Avisos error={error} />
      <form action={entrar}>
        <label>Correo<input name="correo" type="email" autoComplete="username" required /></label>
        <label>Clave<input name="clave" type="password" autoComplete="current-password" required /></label>
        <button>Entrar</button>
      </form>
    </section>
  );
}
