#!/usr/bin/env node
/**
 * Lleva `docs/` al repositorio que solo guarda la web construida (../jdatascreens.jgracia.es-builds), como en jgracia.es.
 * Se para si falta algún enlace de la tienda en web.config.ts: así no se publica una página con botones que no llevan a ningún sitio.
 * Uso: npm run move-docs-to-build [-- --sin-enlaces]
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const DESTINO = path.resolve(ROOT, process.env.BUILDS_DIR ?? '../jdatascreens.jgracia.es-builds');

for (const f of ['index.html', '404.html', 'CNAME', 'sitemap.xml']) {
  if (!fs.existsSync(path.join(DOCS, f))) throw new Error(`Falta docs/${f}: ejecuta antes "npm run build:site"`);
}
if (/class="boton pendiente"/.test(fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8')) && !process.argv.includes('--sin-enlaces')) {
  console.error('Faltan enlaces de Connect IQ Store en web.config.ts. Para moverla igualmente: npm run move-docs-to-build -- --sin-enlaces');
  process.exit(1);
}
fs.mkdirSync(DESTINO, {recursive: true});
fs.rmSync(path.join(DESTINO, 'docs'), {recursive: true, force: true});
fs.cpSync(DOCS, path.join(DESTINO, 'docs'), {recursive: true});
fs.rmSync(DOCS, {recursive: true});
fs.copyFileSync(path.join(ROOT, 'README.md'), path.join(DESTINO, 'README.md'));
console.log(`docs/ y README.md -> ${DESTINO} (haz allí el commit)`);
