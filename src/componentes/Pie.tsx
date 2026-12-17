import { fechaLarga, rutaSeccion, type Edicion, type Idioma } from '../lib/edicion';
import { EnlaceOtroIdioma } from './CambioIdioma';
import { nombresSeccion, textos } from '../lib/textos';
import { pataVigente } from '../lib/pata';

// Pata oficial de los 80 años (archivo PATA.ai). Se oculta sola después de junio de 2027 (ver lib/pata.ts).
const pata = '/marca/pata-80.svg';

const redes = [
  { nombre: 'Instagram', usuario: '@thecolumbusschool', icono: '/marca/red-instagram.svg', url: 'https://www.instagram.com/thecolumbusschool' },
  { nombre: 'Facebook', usuario: '@thecolumbusschool', icono: '/marca/red-facebook.svg', url: 'https://www.facebook.com/thecolumbusschool' },
  { nombre: 'TikTok', usuario: 'thecolumbus.school', icono: '/marca/red-tiktok.svg', url: 'https://www.tiktok.com/@thecolumbus.school' },
  { nombre: 'Spotify', usuario: 'thecolumbus.school', icono: '/marca/red-spotify.svg', url: 'https://open.spotify.com/show/40Myk5Ly5iv80mr5ediFJH' },
];

export function Pie({ idioma, edicion }: { idioma: Idioma; edicion: Edicion }) {
  const t = textos[idioma];
  return (
    <footer className="pie">
      {pataVigente() && (
        <div className="pata">
          <img src={pata} alt={`${t.marca} · 80 Years · To Relive, To Remember`} width={344} height={119} />
        </div>
      )}
      <div className="container arriba">
        <div className="marca">
          <p className="titulo">{t.titulo} <span>{t.tituloAcento}</span></p>
          <p className="detalle">{t.marca} · {t.edicion} {edicion.number} · {fechaLarga(edicion.date, idioma)}</p>
        </div>
        <nav className="enlaces" aria-label={t.seguir}>
          {redes.map((red) => {
            const contenido = <><img src={red.icono} alt={red.nombre} width={26} height={26} />{red.usuario}</>;
            return red.url
              ? <a key={red.nombre} href={red.url} rel="noopener" target="_blank">{contenido}</a>
              : <span key={red.nombre}>{contenido}</span>;
          })}
          <EnlaceOtroIdioma idioma={idioma} />
        </nav>
      </div>
      <div className="container">
        <nav className="secciones" aria-label={t.secciones}>
          <a href={`/${idioma}/issues/`}>{t.archivo}</a>
          {Object.entries(nombresSeccion).map(([clave, nombre]) => (
            <a key={clave} href={rutaSeccion(idioma, clave)}>{nombre[idioma]}</a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
