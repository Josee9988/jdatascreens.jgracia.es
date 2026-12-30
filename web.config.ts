/**
 * El enlace de la tienda y el vídeo.
 * Con el enlace en `null`, la página dice «Muy pronto», el botón sale desactivado y `npm run build` avisa.
 */
export const web = {
  url: 'https://jdatascreens.jgracia.es',

  /**
   * Ficha de JData Screens en Connect IQ Store. PENDIENTE de que Garmin la apruebe: hasta entonces da error a los visitantes.
   * Será https://apps.garmin.com/apps/0a33ac42-b209-4846-89e3-9a645efedaa9
   */
  tienda: null as string | null,

  /**
   * Vídeo de presentación: un archivo de `public/video/` o un enlace de YouTube. Lo abre un botón del pie; si es `null`, no sale.
   * Este termina con «Muy pronto»: al poner el enlace de la tienda, cámbialo por el que dice «Ya disponible».
   */
  video: 'https://youtu.be/yMtDBXO7_Ew' as string | null,
};
