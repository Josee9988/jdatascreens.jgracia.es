// La versión en 3D: une el scroll, el reloj, los nombres de los datos y el reparto del espacio.
import {Color} from 'three';
import {eligeDatos, huecos, reloj, repasa, valores} from './datos';
import {adelanto, diseno, ESCENAS, FIJA, luz, ola, pose, pulso, suave, type Encaje} from './guion';
import {anguloZona, creaPantalla, HUECOS_DE_FABRICA, type Estado, type Parte} from './pantallas';
import {creaReloj, type Reloj} from './reloj';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const raiz = document.documentElement;
/** Reloj arriba y texto debajo. La misma condición está en estilo.css. */
const compactoMQ = matchMedia('(max-aspect-ratio: 11/10), (max-aspect-ratio: 3/2) and (min-height: 521px)');
const tactil = matchMedia('(pointer: coarse)').matches;
const lienzo3D = $<HTMLCanvasElement>('#escena');

// --- Posición del scroll dentro del guion ---
const secciones = ESCENAS.map((id) => $<HTMLElement>(`#${id}`));
const fijos = secciones.map((s) => s.querySelector<HTMLElement>('.fijo')!);
let tramos: {inicio: number; fijo: number; fin: number}[] = [];
function mideSecciones() {
  tramos = secciones.map((s, i) => {
    const inicio = s.offsetTop;
    return {inicio, fijo: Math.max(1, s.offsetHeight - fijos[i].offsetHeight), fin: secciones[i + 1]?.offsetTop ?? Infinity};
  });
}
/** En iPhone el scroll rebota por encima del principio y da valores negativos: cuentan como 0. */
function posicion() {
  const y = Math.max(0, scrollY), i = Math.max(0, tramos.findLastIndex((s) => y >= s.inicio)), {inicio, fijo, fin} = tramos[i];
  if (y - inicio <= fijo || fin === Infinity) return i + FIJA * Math.min(1, (y - inicio) / fijo);
  return i + FIJA + (1 - FIJA) * Math.min(1, (y - inicio - fijo) / Math.max(1, fin - inicio - fijo));
}

// --- Nombres de los datos: líneas hasta el reloj en pantallas anchas, lista iluminada en las verticales ---
interface Nota {li: HTMLLIElement; escena: number; orden: number; parte: Parte; linea: SVGPathElement; punto: SVGCircleElement}
const svg = $<SVGSVGElement>('#lineas');
const nuevo = <K extends 'path' | 'circle'>(n: K) => svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', n));
const notas: Nota[] = secciones.flatMap((s, escena) => {
  const lis = [...s.querySelectorAll<HTMLLIElement>('.datos li')];
  return lis.map((li, i) => {
    const linea = nuevo('path'), punto = nuevo('circle');
    linea.setAttribute('pathLength', '1');
    return {li, escena, orden: i / lis.length, parte: li.dataset.parte as Parte, linea, punto};
  });
});

/** En las pantallas verticales se señala un dato cada vez: se queda encendido y los demás bajan. */
function focoMovil(t: number): {foco: Parte | null; fuerza: number} {
  const escena = Math.floor(t), q = (t - escena) / FIJA, suyas = notas.filter((n) => n.escena === escena);
  if (!suyas.length || q < .06 || q > .98) return {foco: null, fuerza: 0};
  const i = Math.min(suyas.length - 1, Math.floor((q - .06) / .92 * suyas.length));
  return {foco: suyas[i].parte, fuerza: Math.min(suave(q, .06, .12), 1 - suave(q, .92, .98))};
}

// --- Reparto del espacio ---
const CAJA = 4.5; // cm que ocupa el reloj con los botones
interface Reparto {
  compacto: boolean; ancho: number; alto: number; cmAlto: number; cmAncho: number;
  /** Centro y tamaño del reloj en cada escena (solo en vertical). */
  encajes: Encaje[] | null;
  /** Radio de la caja en las escenas centradas, tamaño de los nombres y altura mínima y máxima de los de la izquierda, en píxeles. */
  radio: number; nota: number; techo: number[]; suelo: number[]; cerca: number;
}

function reparte(r: Reloj): Reparto {
  const ancho = lienzo3D.clientWidth, alto = lienzo3D.clientHeight, compacto = compactoMQ.matches;
  const {cmAlto, cmAncho} = r.mide(ancho, alto, compacto ? 4.8 : 4.7);
  const base: Reparto = {compacto, ancho, alto, cmAlto, cmAncho, encajes: null, radio: 0, nota: 0, techo: [], suelo: [], cerca: 0};
  const px = alto / cmAlto; // píxeles por centímetro a 25 cm

  if (compacto) {
    const cabecera = $<HTMLElement>('.barra').offsetHeight + 4;
    base.encajes = fijos.map((f) => {
      const texto = [...f.children].find((h) => (h as HTMLElement).offsetParent && !h.matches('.foto, .esfera, .oculto')) as HTMLElement;
      const libre = texto.offsetTop - cabecera - 8, escala = Math.min(libre / CAJA, ancho / (CAJA + .3), alto * .62 / CAJA);
      return {dist: 25 * px / escala, y: (alto / 2 - cabecera - libre / 2) / escala};
    });
  } else {
    const margen = parseFloat(getComputedStyle(fijos[0]).paddingLeft);
    // En ventanas bajas o estrechas el reloj se queda por debajo de la cabecera
    if (alto <= 520 || ancho < 1100) base.cerca = 1.95 * px * 25 / (alto / 2 - $<HTMLElement>('.barra').offsetHeight - 2);
    // Lo que queda a la izquierda del reloj en las escenas con el texto al lado
    const columna = [0, 5, 6].map((t) => {
      const p = pose(t, null, cmAncho, base.cerca), escala = px * 25 / p.dist;
      return ancho / 2 + (p.x - CAJA / 2) * escala - margen - alto * .03;
    });
    [0, 5, 6].forEach((i, k) => fijos[i].style.setProperty('--columna', `${columna[k].toFixed(0)}px`));
    base.radio = 1.95 * px * 25 / 25.5;
    raiz.style.setProperty('--lado', `${(ancho / 2 - CAJA / 2 * px - margen - 8).toFixed(0)}px`);
    // El nombre más largo cabe siempre entre el reloj y el borde de la ventana
    base.nota = Math.max(13, Math.min(alto * .048, 60, (ancho / 2 - base.radio * 1.4 - 28) / 7.2));
    raiz.style.setProperty('--nota', `${base.nota.toFixed(1)}px`);
    base.techo = fijos.map((f) => {
      const h = f.querySelector<HTMLElement>('.titulo h2');
      return h ? h.offsetTop + h.offsetHeight + base.nota * .9 : 0;
    });
    base.suelo = fijos.map((f) => {
      const p = f.querySelector<HTMLElement>('.titulo h2 + p');
      return p?.offsetHeight ? p.offsetTop - base.nota * .75 : Infinity;
    });
  }
  mideSecciones();
  return base;
}

function colocaNotas(r: Reloj, t: number, p: number, m: Reparto, foco: Parte | null) {
  const escena = Math.floor(t), q = (t - escena) / FIJA;
  for (const n of notas) {
    const suya = n.escena === escena && q <= 1.04, vista = suya && q >= .06 + n.orden * .6;
    n.li.classList.toggle('vista', vista);
    n.li.classList.toggle('foco', m.compacto && suya && n.parte === foco);
    n.linea.classList.toggle('vista', vista && !m.compacto);
    n.punto.classList.toggle('vista', vista && !m.compacto);
    if (m.compacto) {
      n.li.style.transform = '';
      continue;
    }
    if (!suya) continue;
    const {x, y, lado, alto, zona} = n.li.dataset, l = Number(lado);
    let ancla: [number, number] = [Number(x), Number(y)];
    if (zona !== undefined) {
      const a = anguloZona(diseno(t), p) * Math.PI / 180;
      ancla = [180 + 186 * Math.cos(a), 180 + 186 * Math.sin(a)];
    }
    const [px, py] = r.proyecta(...ancla), x1 = m.ancho / 2 + l * m.radio * 1.4;
    const libre = Number(alto) / 1080 * m.alto;
    const y1 = l < 0 ? Math.max(m.techo[escena], Math.min(m.suelo[escena], libre)) : libre, codo = x1 - l * m.radio * .2;
    n.linea.setAttribute('d', `M${px.toFixed(1)} ${py.toFixed(1)}L${codo.toFixed(1)} ${y1.toFixed(1)}H${x1.toFixed(1)}`);
    n.punto.setAttribute('cx', px.toFixed(1));
    n.punto.setAttribute('cy', py.toFixed(1));
    n.punto.setAttribute('r', String(Math.max(3.5, Math.min(6, m.nota * .16))));
    n.li.style.transform = `translate(${(x1 + l * 12).toFixed(1)}px, ${y1.toFixed(1)}px) translate(${l < 0 ? -100 : 0}%, -50%)`;
  }
}

const opacidades: string[] = [];
/** El texto se desvanece antes de que el reloj pase por encima, y el siguiente entra cuando ya ha llegado. */
function desvanece(t: number) {
  fijos.forEach((f, i) => {
    const entra = i ? suave(t, i - .14, i - .01) : 1, sale = i < fijos.length - 1 ? 1 - suave(t, i + FIJA, i + FIJA + .13) : 1;
    const o = Math.min(entra, sale).toFixed(3);
    if (o !== opacidades[i]) f.style.opacity = opacidades[i] = o;
  });
}

export async function arranca(contexto: WebGL2RenderingContext, modelo: Promise<Response>, fija: () => void) {
  await Promise.all(['700', '500'].map((w) => document.fonts.load(`${w} 40px "JData Condensed"`)));
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = tactil ? 1024 : 1280;
  const dibuja = creaPantalla(lienzo);
  const r = await creaReloj(contexto, modelo, lienzo, 'jdatascreens.jgracia.es', tactil);
  raiz.classList.add('viva');

  let m = reparte(r);
  const remide = () => m = reparte(r);
  // El lienzo mide el alto máximo de la ventana: la barra del navegador móvil no lo cambia al esconderse
  new ResizeObserver(remide).observe(lienzo3D);
  compactoMQ.addEventListener('change', remide);

  let t = posicion(), antes = performance.now(), empieza = antes, anterior = '', ultimo = 0, dibujada = 0, vida = 0;
  let enMarcha = true, ultimoTono = '';
  let ratonX = 0, ratonY = 0, sx = 0, sy = 0;
  if (!tactil) addEventListener('pointermove', (e) => {
    ratonX = e.clientX / innerWidth - .5;
    ratonY = e.clientY / innerHeight - .5;
  }, {passive: true});
  const zona = new Color();

  eligeDatos(() => dibujada = 0);

  // Con el vídeo en marcha y a la vista el reloj se queda quieto, para que el vídeo vaya fluido
  const video = document.querySelector('video');
  const viendoVideo = () => {
    if (!video || video.paused || video.ended) return false;
    const {top, bottom} = video.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  };

  function cuadro(ahora: number) {
    if (!enMarcha) return;
    requestAnimationFrame(cuadro);
    const meta = posicion(), quieta = Math.abs(meta - t) < 1e-4 && ahora - empieza > 2500;
    if (quieta && (ahora - ultimo < 30 || viendoVideo())) return; // en reposo basta con la mitad de fotogramas
    ultimo = ahora;
    const dt = Math.max(0, Math.min(.1, (ahora - antes) / 1000)); // el primer fotograma puede llevar una hora anterior al arranque
    antes = ahora;
    t += (meta - t) * (1 - Math.exp(-dt * 8));
    vida += dt;

    const entra = 1 - (1 - Math.max(0, Math.min(1, (ahora - empieza) / 1500))) ** 4;
    const p = pulso(t) + .006 * Math.sin(vida * 1.1), sube = ola(t), cambia = sube > 0 && sube < 1, tipo = cambia ? 'marea' : diseno(t), enDatos = t > 4.8 && t < 5.75;
    if (enDatos) repasa(ahora);

    const señal = m.compacto ? focoMovil(t) : {foco: null, fuerza: 0};
    const seg = vida + t * 45;
    const estado: Estado = {
      diseno: tipo, pulso: p, valores: valores(seg, tipo === 'carrera'), huecos: enDatos ? huecos : HUECOS_DE_FABRICA,
      adelanto: adelanto(t), final: reloj(5400 - adelanto(t) * 1.7), ...señal,
      ...(cambia && {entra: {diseno: 'calles', q: sube}}),
    };
    const huella = [tipo, Math.round(p * 600), Math.floor(seg), estado.valores.distancia, Math.round(estado.adelanto), señal.foco, señal.fuerza.toFixed(1), sube.toFixed(3), ...Object.values(estado.huecos)].join();
    if (huella !== anterior && ahora - dibujada > (cambia ? 15 : 45)) { // subir la textura es lo más caro: unas 20 veces por segundo bastan
      dibujada = ahora;
      anterior = huella;
      dibuja(estado);
      r.textura.needsUpdate = true;
    }

    const lugar = pose(t, m.encajes, m.cmAncho, m.cerca);
    sx += (ratonX - sx) * (1 - Math.exp(-dt * 4));
    sy += (ratonY - sy) * (1 - Math.exp(-dt * 4));
    lugar.giro[1] += sx * .16 + .035 * Math.sin(vida * .43) - 2.6 * (1 - entra);
    lugar.giro[0] += sy * .1 + .02 * Math.sin(vida * .32);
    lugar.dist += 9 * (1 - entra);
    r.coloca(lugar);
    luz(p, zona);
    r.ilumina(zona, 1.7 + 2 * (1 - entra));
    r.pinta();
    desvanece(t);
    colocaNotas(r, t, p, m, señal.foco);
    const tono = `#${zona.getHexString()}`;
    if (tono !== ultimoTono) raiz.style.setProperty('--zona', ultimoTono = tono);
  }

  // No se dibuja con la pestaña oculta ni cuando la guía y las preguntas tapan el reloj
  let tapado = false;
  const revisa = () => {
    const seguir = !document.hidden && !tapado;
    if (seguir && !enMarcha) {
      antes = performance.now();
      requestAnimationFrame(cuadro);
    }
    enMarcha = seguir;
  };
  document.addEventListener('visibilitychange', revisa);
  const lectura = $<HTMLElement>('#lectura');
  addEventListener('scroll', () => {
    const ahora = lectura.getBoundingClientRect().top <= 0;
    if (ahora !== tapado) {
      tapado = ahora;
      revisa();
    }
  }, {passive: true});
  lienzo3D.addEventListener('webglcontextlost', () => {
    enMarcha = false;
    fija();
  });
  empieza = performance.now();
  requestAnimationFrame(cuadro);

  // Solo en local: dónde está el reloj, para pruebas/tamanos.js
  if (import.meta.env.DEV) Object.assign(window, {
    reloj3D: () => {
      t = posicion(); // salta a la escena sin esperar a la animación
      anterior = '';
      const lugar = pose(t, m.encajes, m.cmAncho, m.cerca), escala = m.alto / m.cmAlto * 25 / lugar.dist;
      return {t, x: m.ancho / 2 + lugar.x * escala, y: m.alto / 2 - lugar.y * escala, r: 1.95 * escala};
    },
  });
}
