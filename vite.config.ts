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
    image: `${web.url}/fotos/compartir${ingles ? '-en' : ''}.jpg`, author: autor, ...(url && {installUrl: url}),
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
  return {
    name: 'configuracion',
    buildStart() {
      const faltan = [
        !web.tienda.screens && 'enlace de JData Screens', !web.tienda.race && 'enlace de JData Race', !web.video && 'vídeo final',
      ].filter(Boolean);
      if (faltan.length) this.warn(`PENDIENTE en web.config.ts: ${faltan.join(', ')}`);
    },
    transformIndexHtml(html, {originalUrl}) {
      const es = html
      .replace('<!-- tienda:screens -->', () => enlace('JData Screens', web.tienda.screens))
      .replace('<!-- tienda:race -->', () => enlace('JData Race', web.tienda.race))
      .replace('<!-- video -->', () => video || '')
      .replace('%DATOS_ESTRUCTURADOS%', () => datosEstructurados())
      .replaceAll('%WEB%', web.url);
      return originalUrl?.startsWith('/en/') ? enIngles(es).html : es; // en local; al construir se hace en generateBundle
    },
    generateBundle: {order: 'post', handler(_, archivos) {
      const portada = archivos['index.html'];
      if (portada?.type !== 'asset') throw new Error('No encuentro index.html');
      const {html, sobran} = enIngles(String(portada.source));
      this.emitFile({type: 'asset', fileName: 'en/index.html', source: html});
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
  build: {outDir: 'docs', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 700},
});
