/**
 * El enlace de la tienda y el vídeo.
 * Con el enlace en `null`, la página dice «Muy pronto», el botón sale desactivado y `npm run build` avisa.
 */
export const web = {
  url: 'https://jdatascreens.jgracia.es',

  /** Ficha de JData Screens en Connect IQ Store. */
  tienda: 'https://apps.garmin.com/apps/0a33ac42-b209-4846-89e3-9a645efedaa9' as string | null,

  /**
   * Vídeo de presentación: un archivo de `public/video/` o un enlace de YouTube. Lo abre un botón del pie; si es `null`, no sale.
   */
  video: 'https://youtu.be/yMtDBXO7_Ew' as string | null,
};
