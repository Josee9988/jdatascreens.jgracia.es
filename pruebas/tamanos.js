/**
 * Revisa el reparto de la página en muchos tamaños de ventana. Con `npm start` en marcha, en la consola del navegador:
 *   (await import('/pruebas/tamanos.js')).revisa()                    // en español
 *   (await import('/pruebas/tamanos.js')).revisa(undefined, '/en/')   // en inglés
 *   (await import('/pruebas/tamanos.js')).revisaFotos()               // la versión con fotos
 * Devuelve la lista de fallos: texto sobre la esfera, fuera de la ventana o encima de otro texto.
 */
export const TAMANOS = [
  [280, 653], [320, 480], [320, 568], [344, 882], [360, 640], [360, 800], [375, 667], [390, 844], [412, 915], [430, 932], [540, 720], [600, 960], [768, 1024], [820, 1180], [912, 1368], [1024, 1366],
  [653, 280], [568, 320], [667, 375], [740, 360], [844, 390], [932, 430], [683, 384], [720, 405],
  [800, 600], [1024, 600], [1024, 768], [1180, 820], [1280, 600], [1280, 720], [1280, 800], [1280, 950], [1366, 650], [1440, 780], [1536, 730], [1600, 1000], [1920, 970], [1920, 1080], [2560, 1080], [2560, 1300], [2560, 1440], [3440, 1300], [3440, 1440], [3840, 1080], [3840, 1600], [3840, 2160], [5120, 1440], [5120, 2160],
];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const TEXTOS = 'h1, h2, .fijo > p:not(.oculto), .titulo > p, .datos li, .huecos, .elige, .apps > div, .barra a, .barra button';

function rectangulos(doc, seccion) {
  const win = doc.defaultView, salida = [];
  for (const e of [...seccion.querySelectorAll(TEXTOS), ...doc.querySelectorAll('.barra a, .barra button')]) {
    const estilo = win.getComputedStyle(e);
    if (!e.offsetParent && estilo.position !== 'fixed' || estilo.display === 'none') continue;
    if (e.matches('.datos li') && Number(estilo.opacity) < .5 && !e.classList.contains('vista')) continue;
    let r = e.getBoundingClientRect();
    if (e.matches('h1, h2, p')) { // el ancho real del texto, no el de su caja
      const rango = doc.createRange();
      rango.selectNodeContents(e);
      const c = rango.getBoundingClientRect();
      r = {left: c.left, right: c.right, top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom)};
    }
    if (r.right - r.left < 2) continue;
    salida.push({nombre: (e.textContent.trim() || e.id).replace(/\s+/g, ' ').slice(0, 24), l: r.left, r: r.right, t: r.top, b: r.bottom, barra: !!e.closest('.barra')});
  }
  return salida;
}

export async function revisa(tamanos = TAMANOS, ruta = '/') {
  const fallos = [], resumen = [];
  const marco = document.createElement('iframe'), mide = ([w, h]) => marco.style.cssText = `position:fixed;inset:0 auto auto 0;z-index:99;border:0;width:${w}px;height:${h}px`;
  mide(tamanos[0]);
  marco.src = ruta;
  document.body.append(marco);
  await new Promise((r) => marco.onload = r);
  const win = marco.contentWindow, doc = marco.contentDocument;
  for (let i = 0; i < 200 && !win.reloj3D; i++) await espera(50);
  const cuadros = async (n) => { while (n--) await new Promise((r) => win.requestAnimationFrame(r)); };
  await espera(1600); // la entrada del reloj
  for (const [w, h] of tamanos) {
    mide([w, h]);
    await cuadros(4);
    let menor = 1e9;
    for (const id of ['inicio', 'arco', 'carrera', 'marea', 'calles', 'datos', 'final']) {
      const s = doc.getElementById(id), fijo = s.querySelector('.fijo');
      win.scrollTo({top: s.offsetTop + (s.offsetHeight - fijo.offsetHeight) * (id === 'inicio' ? 0 : .9), behavior: 'instant'});
      win.reloj3D();
      await cuadros(3);
      const textos = rectangulos(doc, s), reloj = win.reloj3D(), donde = `${w}x${h} ${id}`;
      menor = Math.min(menor, reloj.r * 2);
      for (const a of textos) {
        if (a.l < -1 || a.t < -1 || a.r > w + 1 || a.b > h + 1) fallos.push(`${donde}: "${a.nombre}" se sale (${[a.l, a.t, a.r, a.b].map(Math.round)})`);
        const dx = Math.max(a.l - reloj.x, 0, reloj.x - a.r), dy = Math.max(a.t - reloj.y, 0, reloj.y - a.b), toca = reloj.r - Math.hypot(dx, dy);
        if (toca > 1) fallos.push(`${donde}: "${a.nombre}" pisa el reloj ${Math.round(toca)} px`);
        for (const b of textos) {
          if (a === b || textos.indexOf(a) > textos.indexOf(b) || a.barra && b.barra) continue;
          const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t);
          if (x > 1 && y > 4) fallos.push(`${donde}: "${a.nombre}" pisa "${b.nombre}" ${Math.round(x)}x${Math.round(y)}`);
        }
      }
    }
    if (doc.documentElement.scrollWidth > w) fallos.push(`${w}x${h}: scroll horizontal`);
    resumen.push(`${w}x${h}: esfera mínima ${Math.round(menor)} px`);
  }
  marco.remove();
  return {fallos, resumen};
}

/** La versión con fotos: que ningún texto pise la esfera de los datos ni otro texto, ni se salga por los lados. */
export async function revisaFotos(tamanos = TAMANOS, ruta = '/') {
  const fallos = [];
  const marco = document.createElement('iframe'), mide = ([w, h]) => marco.style.cssText = `position:fixed;inset:0 auto auto 0;z-index:99;border:0;width:${w}px;height:${h}px`;
  mide(tamanos[0]);
  marco.src = `${ruta}?sin3d`;
  document.body.append(marco);
  await new Promise((r) => marco.onload = r);
  const win = marco.contentWindow, doc = marco.contentDocument;
  await espera(800);
  for (const [w, h] of tamanos) {
    mide([w, h]);
    await espera(60);
    for (const id of ['inicio', 'arco', 'carrera', 'marea', 'calles', 'datos', 'final']) {
      const s = doc.getElementById(id), donde = `${w}x${h} ${id}`;
      win.scrollTo({top: s.offsetTop, behavior: 'instant'});
      const textos = rectangulos(doc, s), r = id === 'datos' && doc.getElementById('esfera').getBoundingClientRect();
      const barra = Math.max(...textos.filter((t) => t.barra).map((t) => t.b));
      if (r && r.top < barra - 1) fallos.push(`${donde}: la esfera queda bajo la cabecera`);
      for (const a of textos) {
        if (a.l < -1 || a.r > w + 1) fallos.push(`${donde}: "${a.nombre}" se sale`);
        if (r && Math.min(a.r, r.right) - Math.max(a.l, r.left) > 1 && Math.min(a.b, r.bottom) - Math.max(a.t, r.top) > 1) fallos.push(`${donde}: "${a.nombre}" pisa la esfera`);
        for (const b of textos) {
          if (a === b || textos.indexOf(a) > textos.indexOf(b) || a.barra && b.barra) continue;
          const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t);
          if (x > 1 && y > 4) fallos.push(`${donde}: "${a.nombre}" pisa "${b.nombre}" ${Math.round(x)}x${Math.round(y)}`);
        }
      }
    }
    if (doc.documentElement.scrollWidth > w) fallos.push(`${w}x${h}: scroll horizontal`);
  }
  marco.remove();
  return fallos;
}
