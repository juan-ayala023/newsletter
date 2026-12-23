// Lee un .docx desde una ruta, solo para probar la plantilla en este computador.
import fs from 'node:fs';
import { tablasDeDocx as desdeBuffer } from '../src/lib/watson/docx.ts';

export const tablasDeDocx = (ruta) => desdeBuffer(fs.readFileSync(ruta));
