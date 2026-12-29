/**
 * Lo único que hay que tocar antes de publicar.
 * Mientras el enlace sea `null` está PENDIENTE: la página dice «Muy pronto», el botón sale desactivado y `npm run build` avisa.
 */
export const web = {
  url: 'https://jdatascreens.jgracia.es',

  /** Ficha de JData Screens en Connect IQ Store. PENDIENTE: la app aún no está publicada. */
  tienda: null as string | null,

  /**
   * Vídeo final. PENDIENTE: termina diciendo «Ya disponible», así que se pone a la vez que el enlace de la tienda.
   * Copia el .mp4 y su imagen de portada en `public/video/` y pon aquí sus rutas, por ejemplo '/video/jdata.mp4'.
   * Mientras sea `null`, la página no enseña la sección del vídeo.
   */
  video: null as {src: string; portada: string} | null,
};
