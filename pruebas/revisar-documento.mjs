// Uso: npm run revisar -- "ruta/al/documento.docx"
import { leerPlantilla } from '../src/lib/watson/plantilla.ts';
import { tablasDeDocx } from './docx.mjs';

const borrador = leerPlantilla(tablasDeDocx(process.argv[2]));
console.log(`Edición ${borrador.numero ?? '?'} · ${borrador.fecha ?? 'sin fecha'} · ${borrador.noticias.length} noticias`);
for (const n of borrador.noticias) console.log(`  ${n.n}. [${n.seccion} / ${n.bloque}] ${n.titulo.es || n.titulo.en}`);
for (const aviso of borrador.avisos) console.log(`  ! ${aviso}`);
