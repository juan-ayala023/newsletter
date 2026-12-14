import { Avisos } from '../../componentes/panel/Campos';
import { fechaLarga } from '../../lib/edicion';
import { leerEdiciones } from '../../lib/panel/almacen';
import { horaBogota, situacion } from '../../lib/panel/reglas';
import { exigirUsuario } from '../../lib/panel/sesion';
import { crearEdicion } from './acciones';

export default async function Ediciones({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await exigirUsuario();
  const ediciones = (await leerEdiciones()).sort((a, b) => b.number - a.number);
  return (
    <>
      <h1>Ediciones</h1>
      <Avisos {...await searchParams} />
      <section className="caja">
        <table>
          <thead><tr><th>Edición</th><th>Fecha</th><th>Historias</th><th>Estado</th><th /></tr></thead>
          <tbody>
            {ediciones.map((e) => (
              <tr key={e.number}>
                <td>{e.number}{e.demo ? ' (muestra)' : ''}</td>
                <td>{fechaLarga(e.date, 'es')}</td>
                <td>{e.stories.length}</td>
                <td>
                  {situacion(e)}
                  {situacion(e) === 'Programada' && ` para ${horaBogota(e.publishAt!).replace('T', ' ')}`}
                </td>
                <td><a href={`/panel/ediciones/${e.number}/`}>Abrir</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="caja">
        <h2>Nueva edición</h2>
        <form action={crearEdicion} className="en-linea">
          <label>Número<input name="numero" type="number" min={1} max={9999} defaultValue={(ediciones[0]?.number ?? 0) + 1} required /></label>
          <label>Fecha de publicación<input name="fecha" type="date" required /></label>
          <button>Crear</button>
        </form>
      </section>
    </>
  );
}
