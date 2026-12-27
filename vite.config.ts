import {defineConfig, type Plugin} from 'vite';
import {web} from './web.config.ts';

const TIENDA = 'Connect IQ Store';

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
      .replaceAll('%WEB%', web.url),
  };
}

export default defineConfig({
  plugins: [configuracion()],
  build: {outDir: 'docs', emptyOutDir: true, target: 'es2022'},
});
