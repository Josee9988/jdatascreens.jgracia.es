/**
 * Lo único que hay que tocar antes de publicar.
 * Mientras el enlace sea `null` está PENDIENTE: la página dice «Muy pronto», el botón sale desactivado y `npm run build` avisa.
 */
export const web = {
  url: 'https://jdatascreens.jgracia.es',

  /** Ficha de JData Screens en Connect IQ Store. PENDIENTE: la app aún no está publicada. */
  tienda: null as string | null,

  /**
   * Vídeo de presentación y su imagen de portada, en `public/video/`. Si es `null`, la página no enseña la sección.
   * PENDIENTE: termina con «Muy pronto». Cuando la app esté en la tienda, cámbialo por el que dice «Ya disponible».
   */
  video: {src: '/video/jdata-pronto.mp4', portada: '/video/portada.webp'} as {src: string; portada: string} | null,
};
