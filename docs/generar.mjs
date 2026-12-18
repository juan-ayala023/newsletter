// Convierte los documentos de docs/*.html a PDF con Chrome. Uso: node docs/generar.mjs
import { execFileSync } from 'node:child_process';
import { readdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const perfil = mkdtempSync(path.join(tmpdir(), 'pdf-'));
for (const nombre of readdirSync(aqui).filter((n) => n.endsWith('.html'))) {
  const salida = path.join(aqui, nombre.replace('.html', '.pdf'));
  execFileSync(chrome, ['--headless=new', `--user-data-dir=${perfil}`, '--no-pdf-header-footer', `--print-to-pdf=${salida}`, pathToFileURL(path.join(aqui, nombre)).href], { stdio: 'ignore' });
  console.log(salida);
}
