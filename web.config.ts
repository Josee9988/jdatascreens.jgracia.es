/**
 * Lo único que hay que tocar antes de publicar.
 * Mientras un enlace sea `null` está PENDIENTE: el botón sale desactivado y `npm run build` avisa.
 */
export const web = {
  url: 'https://jdatascreens.jgracia.es',

  /** Fichas de las apps en Connect IQ Store. PENDIENTE: las apps aún no están publicadas. */
  tienda: {
    screens: null as string | null,
    race: null as string | null,
  },

  /**
   * Vídeo final. PENDIENTE: falta el render definitivo.
   * Copia el .mp4 y su imagen de portada en `public/video/` y pon aquí sus rutas, por ejemplo '/video/jdata.mp4'.
   * Mientras sea `null`, la página no enseña la sección del vídeo.
   */
  video: null as {src: string; portada: string} | null,
};
