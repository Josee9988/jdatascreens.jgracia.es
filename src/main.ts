import {eligeDatos, huecos, valores} from './datos';
import {selectorDeIdioma, vaASeccion} from './idioma';
import {creaPantalla} from './pantallas';

const raiz = document.documentElement;
const hay3D = () => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
};

/** Versión con imágenes: sin WebGL, si algo falla o si el visitante pide menos movimiento. */
async function fija() {
  raiz.classList.remove('viva');
  raiz.classList.add('fija');
  vaASeccion(); // las escenas cambian de alto
  document.querySelectorAll<HTMLElement>('.fijo').forEach((f) => f.style.opacity = '');
  await Promise.all(['700', '500'].map((w) => document.fonts.load(`${w} 40px "Saira Extra Condensed"`)));
  const esfera = document.querySelector<HTMLCanvasElement>('#esfera')!, dibuja = creaPantalla(esfera);
  const pinta = () => dibuja({diseno: 'arco', pulso: .7, valores: valores(270), huecos, adelanto: 0, final: '', foco: null, fuerza: 0});
  eligeDatos(pinta);
  pinta();
}

// Sobre la guía y las preguntas, la cabecera lleva fondo para que el texto no pase por debajo
new IntersectionObserver(([e]) => raiz.classList.toggle('leyendo', e.isIntersecting), {rootMargin: '0px 0px -92% 0px'})
  .observe(document.querySelector('#lectura')!);

selectorDeIdioma();
vaASeccion();

const sin3D = new URLSearchParams(location.search).has('sin3d'); // para revisar esta versión: /?sin3d
if (sin3D || matchMedia('(prefers-reduced-motion: reduce)').matches || !hay3D()) fija();
else import('./viva').then((m) => m.arranca(fija)).catch((e) => {
  console.warn('Sin 3D:', e);
  fija();
});
