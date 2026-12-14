import type { Metadata } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/inter';
import '../../estilos/base.css';
import '../../estilos/panel.css';
import { usuarioActual } from '../../lib/panel/sesion';
import { cerrarSesion } from './acciones';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { default: 'Panel · Newsletter TCS', template: '%s · Panel' },
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.svg' },
};

export default async function PlantillaPanel({ children }: { children: React.ReactNode }) {
  const usuario = await usuarioActual();
  return (
    <html lang="es">
      <body className="panel">
        <header>
          <a href="/panel/">Panel del newsletter</a>
          {usuario && (
            <form action={cerrarSesion}>
              <span>{usuario.name} · {usuario.role === 'aprobador' ? 'Aprueba' : 'Edita'}</span>
              <button className="secundario">Salir</button>
            </form>
          )}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
