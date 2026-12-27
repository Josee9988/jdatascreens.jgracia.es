// Lo mínimo para arrancar: va dentro del HTML (vite.config.ts) y elige entre el reloj en 3D y las fotos.
import {seccionActual, selectorDeIdioma, vaASeccion} from './idioma';

const raiz = document.documentElement;
const boton3D = document.querySelector<HTMLButtonElement>('#ver3d')!;

/**
 * El contexto de WebGL2 que usará el reloj. Sin tarjeta gráfica el navegador dibuja el 3D con el procesador y va a tirones:
 * con `exigente` no se acepta y salen las fotos.
 */
function contexto(exigente: boolean) {
  const gl = document.querySelector<HTMLCanvasElement>('#escena')!.getContext('webgl2', {
    alpha: false, antialias: true, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: exigente,
  });
  if (!gl || !exigente) return gl;
  const tarjeta = gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER;
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(tarjeta)) ? null : gl;
}

function guardado() {
  try {
    return localStorage.getItem('vista');
  } catch {
    return null;
  }
}

/** Estado del botón 3D: pulsado con el reloj en 3D, tachado con las fotos. */
function marca3D(si: boolean) {
  boton3D.setAttribute('aria-pressed', String(si));
  boton3D.title = raiz.lang === 'en' ? (si ? 'Switch to photos, without 3D' : 'Switch to 3D') : (si ? 'Ver con fotos, sin 3D' : 'Ver en 3D');
}

/** Versión con fotos: si se elige, sin WebGL, si algo falla o si el visitante pide menos movimiento. */
async function fija() {
  raiz.classList.remove('viva');
  raiz.classList.add('fija');
  marca3D(false);
  // Lo que hubiera medido la versión 3D
  for (const v of ['--lado', '--nota']) raiz.style.removeProperty(v);
  document.querySelectorAll<HTMLElement>('.fijo').forEach((f) => f.removeAttribute('style'));
  document.querySelectorAll<HTMLElement>('.datos li').forEach((l) => l.style.transform = '');
  vaASeccion(); // las escenas cambian de alto
  (await import('./fotos')).esfera();
}

// Sobre la guía y las preguntas, la cabecera lleva fondo para que el texto no pase por debajo
new IntersectionObserver(([e]) => raiz.classList.toggle('leyendo', e.isIntersecting), {rootMargin: '0px 0px -92% 0px'})
  .observe(document.querySelector('#lectura')!);

selectorDeIdioma();
vaASeccion();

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

// La clase "fija" ya viene puesta desde el <head> si se han pedido las fotos
const pideFotos = raiz.classList.contains('fija'), gl = pideFotos ? null : contexto(guardado() !== '3d');
boton3D.hidden = !('WebGL2RenderingContext' in window) || !pideFotos && !gl && guardado() === '3d';
marca3D(!!gl);
if (gl) {
  const modelo = fetch('/modelo/reloj.bin');
  import('./viva').then((m) => m.arranca(gl, modelo, fija)).catch((e) => {
    console.warn('Sin 3D:', e);
    fija();
  });
} else fija();
