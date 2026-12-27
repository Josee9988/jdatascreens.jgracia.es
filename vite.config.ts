import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {promisify} from 'node:util';
import {defineConfig, type Plugin} from 'vite';
import {TEXTOS} from './i18n/en.ts';
import {traduce} from './i18n/traduce.ts';
import {web} from './web.config.ts';

const TIENDA = 'Connect IQ Store';

/** Datos estructurados: la web, su autor y las dos apps. Sin precio ni valoraciones hasta que existan. */
function datosEstructurados(ingles = false) {
  const t = (s: string) => ingles ? TEXTOS[s] : s, pagina = `${web.url}/${ingles ? 'en/' : ''}`;
  const autor = {'@id': 'https://jgracia.es/#person'};
  const app = (id: string, name: string, description: string, url: string | null) => ({
    '@type': 'SoftwareApplication', '@id': `${web.url}/#${id}`, name, description: t(description), url: pagina, inLanguage: ['es', 'en'],
    applicationCategory: 'SportsApplication', operatingSystem: 'Connect IQ', availableOnDevice: t('Relojes Garmin compatibles con las apps'),
    image: `${web.url}/fotos/compartir.jpg`, author: autor, ...(url && {installUrl: url}),
  });
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {'@type': 'Person', ...autor, name: 'Jose Gracia Berenguer', url: 'https://jgracia.es/'},
      {'@type': 'WebSite', '@id': `${web.url}/#web`, url: `${web.url}/`, name: 'JData', inLanguage: ['es', 'en'], publisher: autor},
      app('screens', 'JData Screens', 'Campo de datos para entrenar con ritmo, distancia, tiempo y pulso con su zona. Tres diseños y cuatro huecos configurables.', web.tienda.screens),
      app('race', 'JData Race', 'Campo de datos para el día de carrera: adelanto sobre la meta, indicador y tiempo final previsto.', web.tienda.race),
    ],
  });
}

/** Añade a cada foto su versión AVIF, que pesa un tercio menos. El WebP queda para los navegadores que no lo leen. */
const conAvif = (html: string) => html.replace(/<picture[\s\S]*?<\/picture>|<img [^>]*srcset="[^>]*>/g, (foto) => {
  const avif = (s: string) => s.replace(/(\/fotos\/[\w/-]+)\.webp/g, (_, ruta) => {
    if (!existsSync(`public${ruta}.avif`)) throw new Error(`Falta public${ruta}.avif: ejecuta modelo/imagenes.py`);
    return `${ruta}.avif`;
  });
  const img = foto.match(/<img [^>]*>/)![0], atributo = (n: string) => img.match(new RegExp(`\\s${n}="[^"]*"`))?.[0] ?? '';
  const propia = `<source type="image/avif" srcset="${avif((atributo('srcset') || atributo('src')).split('"')[1])}"${atributo('sizes')}>`;
  if (!foto.startsWith('<picture')) return `<picture>${propia}${img}</picture>`;
  const vertical = foto.match(/<source [^>]*>/)![0];
  return foto.replace(vertical, () => `${avif(vertical).replace('<source', '<source type="image/avif"')}${propia}${vertical}`);
});

/** Quita comentarios y sangrías, y mete dentro la hoja de estilos y el arranque: la página se ve con una sola petición. */
function compacta(html: string, css: string, js: string) {
  const cambia = (s: string, de: RegExp, a: string) => {
    if (!de.test(s)) throw new Error(`No encuentro ${de} en index.html`);
    return s.replace(de, () => a);
  };
  let s = html.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s*\n\s*/g, '\n');
  s = cambia(s, /<link rel="stylesheet"[^>]*>/, `<style>${css}</style>`);
  return cambia(s, /<script type="module"[^>]*><\/script>/, `<script type="module">${js}</script>`);
}

/** Rellena index.html con web.config.ts: enlaces de la tienda y sección del vídeo. La versión en inglés sale de la misma página, con i18n/en.ts. */
function configuracion(): Plugin {
  const enlace = (nombre: string, url: string | null) => url
    ? `<a class="boton" href="${url}">${nombre} en ${TIENDA}</a>`
    : `<a class="boton pendiente" role="link" aria-disabled="true" title="Enlace pendiente">${nombre} en ${TIENDA}</a>`;
  const video = web.video && `
    <section class="video" aria-label="Vídeo de presentación">
      <video controls playsinline preload="none" poster="${web.video.portada}" width="1920" height="1080">
        <source src="${web.video.src}" type="video/mp4">
      </video>
    </section>`;
  const enIngles = (html: string) => {
    if (!html.includes(datosEstructurados())) throw new Error('No encuentro los datos estructurados');
    return traduce(html.replace(datosEstructurados(), () => datosEstructurados(true)), web.url);
  };
  /** Textos que solo aparecen a veces o que van en los datos estructurados. */
  const FUERA_DE_LA_PAGINA = new Set(Object.keys(TEXTOS).filter((t) => /^(Campo de datos|Relojes Garmin compatibles|Vídeo de|Enlace pendiente)/.test(t)));
  let tipos: Promise<unknown> | undefined;
  return {
    name: 'configuracion',
    buildStart() {
      const faltan = [
        !web.tienda.screens && 'enlace de JData Screens', !web.tienda.race && 'enlace de JData Race', !web.video && 'vídeo final',
      ].filter(Boolean);
      if (faltan.length) this.warn(`PENDIENTE en web.config.ts: ${faltan.join(', ')}`);
      // Los tipos se comprueban a la vez que se construye; si fallan, docs/ no se toca
      if (!this.meta.watchMode) {
        tipos = promisify(execFile)('node_modules/.bin/tsc', ['--noEmit']);
        tipos.catch(() => {});
      }
    },
    transformIndexHtml(html, {originalUrl, server}) {
      const es = html
      .replace('<!-- tienda:screens -->', () => enlace('JData Screens', web.tienda.screens))
      .replace('<!-- tienda:race -->', () => enlace('JData Race', web.tienda.race))
      .replace('<!-- video -->', () => video || '')
      .replace('%DATOS_ESTRUCTURADOS%', () => datosEstructurados())
      .replaceAll('%WEB%', web.url);
      if (!server) return es; // al construir, el inglés y las fotos AVIF se hacen en generateBundle
      return conAvif(originalUrl?.startsWith('/en/') ? enIngles(es).html : es);
    },
    generateBundle: {order: 'post', async handler(_, archivos) {
      await tipos?.catch((e) => this.error(`Tipos:\n${e.stdout || e.message}`));
      const portada = archivos['index.html'];
      if (portada?.type !== 'asset') throw new Error('No encuentro index.html');
      const {html, sobran} = enIngles(String(portada.source));
      const css = Object.values(archivos).find((a) => a.fileName.endsWith('.css')), js = Object.values(archivos).find((a) => a.type === 'chunk' && a.isEntry);
      if (css?.type !== 'asset' || js?.type !== 'chunk') throw new Error('No encuentro los estilos o el arranque');
      const dentro = js.code.replaceAll(/import\((['"`])\.\//g, 'import($1/assets/').trim();
      if (/\bfrom\s*['"`]|<\/script/.test(dentro)) throw new Error('El arranque no puede compartir archivos con el resto: revisa los import de src/main.ts');
      portada.source = compacta(conAvif(String(portada.source)), String(css.source).trim(), dentro);
      this.emitFile({type: 'asset', fileName: 'en/index.html', source: compacta(conAvif(html), String(css.source).trim(), dentro)});
      delete archivos[css.fileName];
      delete archivos[js.fileName];
      const deMas = sobran.filter((t) => !FUERA_DE_LA_PAGINA.has(t));
      if (deMas.length) this.warn(`Ya no se usan en i18n/en.ts:\n- ${deMas.join('\n- ')}`);

      const hoy = new Date().toISOString().slice(0, 10);
      this.emitFile({type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['/', '/en/'].map((ruta) => `  <url>
    <loc>${web.url}${ruta}</loc><lastmod>${hoy}</lastmod>
    <xhtml:link rel="alternate" hreflang="es" href="${web.url}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${web.url}/en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${web.url}/"/>
  </url>`).join('\n')}
</urlset>
`});
      this.emitFile({type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${web.url}/sitemap.xml\n`});
      this.emitFile({type: 'asset', fileName: 'CNAME', source: `${new URL(web.url).hostname}\n`});
      this.emitFile({type: 'asset', fileName: '.nojekyll', source: ''});
    }},
  };
}

export default defineConfig({
  plugins: [configuracion()],
  build: {outDir: 'docs', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 700, modulePreload: {polyfill: false}},
});
