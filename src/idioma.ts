/** Con una dirección como /en/#guia, salta a la sección sin recorrer toda la página. */
export const vaASeccion = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'});

/** Sección que se está viendo, para volver a ella en otra versión de la página. */
export function seccionActual() {
  const s = [...document.querySelectorAll<HTMLElement>('main section[id]')].findLast((x) => x.getBoundingClientRect().top <= innerHeight / 2);
  return s && s.id !== 'inicio' ? s.id : '';
}

/** Selector ES / EN: guarda la elección y abre el otro idioma por la misma sección. */
export function selectorDeIdioma() {
  const enlaces = [...document.querySelectorAll<HTMLAnchorElement>('.idiomas a')];
  // «auxclick» es el botón central, que abre otra pestaña
  for (const clic of ['click', 'auxclick']) enlaces.forEach((a) => a.addEventListener(clic, () => {
    try {
      localStorage.setItem('idioma', a.lang);
    } catch { /* sin almacenamiento, el enlace funciona igual */ }
    a.search = location.search;
    a.hash = seccionActual();
  }));
}
