/** La página en inglés (/en/) lleva lang="en" en el HTML. */
export const ingles = document.documentElement.lang === 'en';

/** Con una dirección como /en/#guia, salta a la sección sin recorrer toda la página. */
export const vaASeccion = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'});

/** Selector ES / EN: guarda la elección y abre el otro idioma por la misma sección. */
export function selectorDeIdioma() {
  const enlaces = [...document.querySelectorAll<HTMLAnchorElement>('.idiomas a')];
  enlaces.forEach((a) => a.addEventListener('click', () => {
    try {
      localStorage.setItem('idioma', a.lang);
    } catch { /* sin almacenamiento, el enlace funciona igual */ }
    const seccion = [...document.querySelectorAll<HTMLElement>('main section[id]')].findLast((s) => s.getBoundingClientRect().top <= innerHeight / 2);
    a.search = location.search;
    a.hash = seccion && seccion.id !== 'inicio' ? seccion.id : '';
  }));
}
