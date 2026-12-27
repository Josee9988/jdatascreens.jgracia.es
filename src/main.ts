import {eligeDatos, huecos, valores} from './datos';
import {ingles, seccionActual, selectorDeIdioma, vaASeccion} from './idioma';
import {creaPantalla} from './pantallas';

const raiz = document.documentElement;
const hay3D = () => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
};

/** Estado del botón 3D: pulsado con el reloj en 3D, tachado con las fotos. */
function marca3D(si: boolean) {
  const b = document.querySelector<HTMLButtonElement>('#ver3d')!;
  b.setAttribute('aria-pressed', String(si));
  b.title = si ? (ingles ? 'Switch to photos, without 3D' : 'Ver con fotos, sin 3D') : (ingles ? 'Switch to 3D' : 'Ver en 3D');
}

/** Versión con imágenes: sin WebGL, si algo falla o si el visitante pide menos movimiento. */
async function fija() {
  raiz.classList.remove('viva');
  raiz.classList.add('fija');
  marca3D(false);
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

// Con 3D o con fotos: manda la dirección (/?sin3d), después lo elegido con el botón y, si no, lo que pida el sistema
const boton3D = document.querySelector<HTMLButtonElement>('#ver3d')!, puede3D = hay3D();
const pedido = new URLSearchParams(location.search).has('sin3d') ? 'fotos' : guardado();
const con3D = puede3D && (pedido ? pedido === '3d' : !matchMedia('(prefers-reduced-motion: reduce)').matches);

function guardado() {
  try {
    return localStorage.getItem('vista');
  } catch {
    return null;
  }
}

boton3D.hidden = !puede3D;
boton3D.addEventListener('click', () => {
  const nueva = raiz.classList.contains('fija') ? '3d' : 'fotos', url = new URL(location.href);
  url.searchParams.delete('sin3d');
  try {
    localStorage.setItem('vista', nueva);
  } catch { // sin almacenamiento, la elección va en la dirección
    if (nueva === 'fotos') url.searchParams.set('sin3d', '');
  }
  url.hash = seccionActual();
  history.scrollRestoration = 'manual';
  history.replaceState(null, '', url);
  location.reload();
});

marca3D(con3D);
if (!con3D) fija();
else import('./viva').then((m) => m.arranca(fija)).catch((e) => {
  console.warn('Sin 3D:', e);
  fija();
});
