import {defineConfig, type Plugin} from 'vite';
import {web} from './web.config.ts';

const TIENDA = 'Connect IQ Store';

/** Datos estructurados: la web, su autor y las dos apps. Sin precio ni valoraciones hasta que existan. */
function datosEstructurados() {
  const autor = {'@id': 'https://jgracia.es/#person'};
  const app = (id: string, name: string, description: string, url: string | null) => ({
    '@type': 'SoftwareApplication', '@id': `${web.url}/#${id}`, name, description, url: `${web.url}/`, inLanguage: ['es', 'en'],
    applicationCategory: 'SportsApplication', operatingSystem: 'Connect IQ', availableOnDevice: 'Relojes Garmin con Connect IQ',
    image: `${web.url}/fotos/compartir.jpg`, author: autor, ...(url && {installUrl: url}),
  });
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {'@type': 'Person', ...autor, name: 'Jose Gracia Berenguer', url: 'https://jgracia.es/'},
      {'@type': 'WebSite', '@id': `${web.url}/#web`, url: `${web.url}/`, name: 'JData', inLanguage: 'es-ES', publisher: autor},
      app('screens', 'JData Screens', 'Campo de datos para entrenar con ritmo, distancia, tiempo y pulso con su zona. Tres diseños y cuatro huecos configurables.', web.tienda.screens),
      app('race', 'JData Race', 'Campo de datos para el día de carrera: adelanto sobre la meta, indicador y tiempo final previsto.', web.tienda.race),
    ],
  });
}

/** Rellena index.html con web.config.ts: enlaces de la tienda y sección del vídeo. */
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
  return {
    name: 'configuracion',
    buildStart() {
      const faltan = [
        !web.tienda.screens && 'enlace de JData Screens', !web.tienda.race && 'enlace de JData Race', !web.video && 'vídeo final',
      ].filter(Boolean);
      if (faltan.length) this.warn(`PENDIENTE en web.config.ts: ${faltan.join(', ')}`);
    },
    transformIndexHtml: (html) => html
      .replace('<!-- tienda:screens -->', () => enlace('JData Screens', web.tienda.screens))
      .replace('<!-- tienda:race -->', () => enlace('JData Race', web.tienda.race))
      .replace('<!-- video -->', () => video || '')
      .replace('%DATOS_ESTRUCTURADOS%', () => datosEstructurados())
      .replaceAll('%WEB%', web.url),
    generateBundle() {
      const hoy = new Date().toISOString().slice(0, 10);
      this.emitFile({type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${web.url}/</loc><lastmod>${hoy}</lastmod></url>
</urlset>
`});
      this.emitFile({type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${web.url}/sitemap.xml\n`});
      this.emitFile({type: 'asset', fileName: 'CNAME', source: `${new URL(web.url).hostname}\n`});
      this.emitFile({type: 'asset', fileName: '.nojekyll', source: ''});
    },
  };
}

export default defineConfig({
  plugins: [configuracion()],
  build: {outDir: 'docs', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 700},
});
