import {Color} from 'three';
import {adelanto, diseno, ESCENAS, FIJA, luz, pose, pulso, suave} from './guion';
import {anguloZona, creaPantalla, HUECOS_DE_FABRICA, zonaDe, type Dato, type Estado, type Hueco, type Parte} from './pantallas';
import {creaReloj, type Reloj} from './reloj';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element>(s: string, en: ParentNode = document) => [...en.querySelectorAll<T>(s)];
const raiz = document.documentElement;
const compactoMQ = matchMedia('(max-width: 900px), (max-aspect-ratio: 11/10)');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const tactil = matchMedia('(pointer: coarse)').matches;

// --- Posición del scroll dentro del guion ---
const secciones = ESCENAS.map((id) => $<HTMLElement>(`#${id}`));
let tramos: {inicio: number; fijo: number; fin: number}[] = [];
function mideSecciones() {
  tramos = secciones.map((s, i) => {
    const inicio = s.offsetTop, fin = secciones[i + 1]?.offsetTop ?? inicio + s.offsetHeight;
    return {inicio, fijo: Math.max(1, s.offsetHeight - innerHeight), fin};
  });
}
function posicion() {
  const y = scrollY, i = Math.max(0, tramos.findLastIndex((s) => y >= s.inicio)), {inicio, fijo, fin} = tramos[i];
  if (y - inicio <= fijo) return i + FIJA * (y - inicio) / fijo;
  return i + FIJA + (1 - FIJA) * Math.min(1, (y - inicio - fijo) / Math.max(1, fin - inicio - fijo));
}

// --- Datos del reloj ---
const reloj = (seg: number) => {
  const h = Math.floor(seg / 3600), m = Math.floor(seg / 60) % 60, s = String(Math.floor(seg) % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};
const coma = (n: number) => n.toFixed(2).replace('.', ',');
const RITMO = [292, 291, 289, 288, 288, 287, 286, 288, 290, 291, 289, 287];
const huecos: Record<Hueco, Dato> = {...HUECOS_DE_FABRICA};

function valores(seg: number, carrera: boolean): Record<Dato, string> {
  const k = Math.floor(seg), r = RITMO[Math.floor(k / 2) % 12], ritmo = carrera ? r - 36 : r;
  return {
    ritmo: reloj(ritmo), medio: carrera ? '4:14' : '4:56', distancia: coma((carrera ? 12.31 : 8.33) + seg / ritmo),
    tiempo: reloj((carrera ? 3120 : 2470) + k), ritmoVuelta: '4:41', distanciaVuelta: coma(.52 + seg / ritmo),
    tiempoVuelta: reloj(150 + k), cadencia: String(174 + k % 3), pulsoMedio: '151', pulsoMaximo: '176', calorias: String(612 + Math.floor(k / 6)),
    desnivel: '128', hora: '8:42',
  };
}

// --- Nombres de los datos: líneas hasta el reloj en pantallas anchas, lista iluminada en el móvil ---
interface Nota {li: HTMLLIElement; escena: number; orden: number; parte: Parte; linea: SVGPathElement; punto: SVGCircleElement}
const svg = $<SVGSVGElement>('#lineas');
const nuevo = <K extends 'path' | 'circle'>(n: K) => svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', n));
const notas: Nota[] = secciones.flatMap((s, escena) => {
  const lis = $$<HTMLLIElement>('.datos li', s);
  return lis.map((li, i) => {
    const linea = nuevo('path'), punto = nuevo('circle');
    linea.setAttribute('pathLength', '1');
    punto.setAttribute('r', '6');
    return {li, escena, orden: i / lis.length, parte: li.dataset.parte as Parte, linea, punto};
  });
});

function colocaNotas(r: Reloj, t: number, p: number, compacto: boolean, radio: number, foco: Parte | null) {
  const escena = Math.floor(t), q = (t - escena) / FIJA;
  for (const n of notas) {
    const suya = n.escena === escena && q <= 1.04;
    const vista = suya && q >= .06 + n.orden * .6;
    n.li.classList.toggle('vista', vista);
    n.linea.classList.toggle('vista', vista && !compacto);
    n.punto.classList.toggle('vista', vista && !compacto);
    n.li.classList.toggle('foco', compacto && suya && n.parte === foco);
    if (compacto) {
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
    const [px, py] = r.proyecta(...ancla), x1 = innerWidth / 2 + l * radio * 1.4, y1 = Number(alto) / 1080 * innerHeight;
    const codo = x1 - l * radio * .2;
    n.linea.setAttribute('d', `M${px.toFixed(1)} ${py.toFixed(1)}L${codo.toFixed(1)} ${y1.toFixed(1)}H${x1.toFixed(1)}`);
    n.punto.setAttribute('cx', px.toFixed(1));
    n.punto.setAttribute('cy', py.toFixed(1));
    n.li.style.transform = `translate(${(x1 + l * 14).toFixed(1)}px, ${y1.toFixed(1)}px) translate(${l < 0 ? -100 : 0}%, -50%)`;
  }
}

/** En el móvil se señala un dato cada vez: se queda encendido y los demás bajan. */
function focoMovil(t: number): {foco: Parte | null; fuerza: number} {
  const escena = Math.floor(t), q = (t - escena) / FIJA, suyas = notas.filter((n) => n.escena === escena);
  if (!suyas.length || q < .06 || q > .98) return {foco: null, fuerza: 0};
  const i = Math.min(suyas.length - 1, Math.floor((q - .06) / .92 * suyas.length));
  return {foco: suyas[i].parte, fuerza: Math.min(suave(q, .06, .12), 1 - suave(q, .92, .98))};
}

// --- "Tú eliges": los botones cambian el reloj de verdad ---
const botones = $$<HTMLButtonElement>('.elige button');
let elegido = false, paso = 4, siguiente = 0;
const huecoActual = () => $<HTMLInputElement>('.huecos input:checked').value as Hueco;
const marcaBoton = () => botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dato === huecos[huecoActual()])));
botones.forEach((b) => b.addEventListener('click', () => {
  elegido = true;
  huecos[huecoActual()] = b.dataset.dato as Dato;
  marcaBoton();
}));
$('.huecos').addEventListener('change', () => {
  elegido = true;
  marcaBoton();
});
/** Mientras nadie toque nada, el hueco grande va pasando por todos los datos. */
function repasa(ahora: number, dentro: boolean) {
  if (elegido || !dentro || ahora < siguiente) return;
  siguiente = ahora + 1100;
  huecos.grande = botones[paso++ % botones.length].dataset.dato as Dato;
  marcaBoton();
}
marcaBoton();

// --- Arranque ---
async function arranca() {
  await Promise.all(['700', '500'].map((w) => document.fonts.load(`${w} 40px "Saira Extra Condensed"`)));
  const compacto0 = compactoMQ.matches;
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = compacto0 || tactil ? 1024 : 1280;
  const dibuja = creaPantalla(lienzo);
  const r = await creaReloj($<HTMLCanvasElement>('#escena'), lienzo, location.hostname.endsWith('jgracia.es') ? location.hostname : 'jdatascreens.jgracia.es', compacto0 || tactil);

  let medida = {cmAlto: 6, cmAncho: 10}, compacto = compacto0;
  const mide = () => {
    compacto = compactoMQ.matches;
    medida = r.mide(innerWidth, innerHeight, 4.7);
    mideSecciones();
  };
  mide();
  addEventListener('resize', mide);
  new ResizeObserver(mideSecciones).observe(document.body);

  let t = posicion(), antes = performance.now(), anterior = '', empieza = antes, ultimo = 0, dibujada = 0, enMarcha = true;
  let ratonX = 0, ratonY = 0, sx = 0, sy = 0;
  if (!tactil) addEventListener('pointermove', (e) => {
    ratonX = e.clientX / innerWidth - .5;
    ratonY = e.clientY / innerHeight - .5;
  }, {passive: true});
  const zona = new Color(), estilo = new Color();

  function cuadro(ahora: number) {
    if (!enMarcha) return;
    requestAnimationFrame(cuadro);
    const meta = posicion(), parado = Math.abs(meta - t) < 1e-4 && ahora - empieza > 2500;
    if (parado && ahora - ultimo < 30) return; // en reposo basta con la mitad de fotogramas
    ultimo = ahora;
    const dt = Math.min(.1, (ahora - antes) / 1000);
    antes = ahora;
    t += (meta - t) * (1 - Math.exp(-dt * 8));

    const entra = 1 - (1 - Math.min(1, (ahora - empieza) / 1500)) ** 4;
    const p = pulso(t) + .006 * Math.sin(ahora / 900), tipo = diseno(t), enDatos = t > 4.7 && t < 5.75;
    repasa(ahora, enDatos);

    const señal = compacto ? focoMovil(t) : {foco: null, fuerza: 0};
    const seg = (ahora - empieza) / 1000 + t * 45;
    const estado: Estado = {
      diseno: tipo, pulso: p, valores: valores(seg, tipo === 'carrera'), huecos: enDatos ? huecos : HUECOS_DE_FABRICA,
      adelanto: adelanto(t), final: reloj(5400 - adelanto(t) * 1.7), ...señal,
    };
    const huella = [tipo, Math.round(p * 600), Math.floor(seg), estado.valores.distancia, Math.round(estado.adelanto), señal.foco, señal.fuerza.toFixed(1), ...Object.values(estado.huecos)].join();
    if (huella !== anterior && ahora - dibujada > 45) { // subir la textura es lo más caro: unas 20 veces por segundo bastan
      dibujada = ahora;
      anterior = huella;
      dibuja(estado);
      r.textura.needsUpdate = true;
    }

    const lugar = pose(t, compacto, medida.cmAncho, medida.cmAlto);
    sx += (ratonX - sx) * (1 - Math.exp(-dt * 4));
    sy += (ratonY - sy) * (1 - Math.exp(-dt * 4));
    lugar.giro[1] += sx * .16 + .035 * Math.sin(ahora / 2300) - 2.6 * (1 - entra);
    lugar.giro[0] += sy * .1 + .02 * Math.sin(ahora / 3100);
    lugar.dist -= 5 * (1 - entra);
    r.coloca(lugar);
    luz(p, zona);
    r.ilumina(zona, 1.7 + 2 * (1 - entra));
    r.pinta();
    colocaNotas(r, t, p, compacto, 1.95 * innerHeight / medida.cmAlto, señal.foco);
    raiz.style.setProperty('--zona', `#${estilo.copy(zona).getHexString()}`);
    raiz.dataset.zona = String(zonaDe(p) + 1);
  }
  document.addEventListener('visibilitychange', () => {
    const seguir = !document.hidden;
    if (seguir && !enMarcha) {
      antes = performance.now();
      requestAnimationFrame(cuadro);
    }
    enMarcha = seguir;
  });
  raiz.classList.add('viva');
  empieza = performance.now();
  requestAnimationFrame(cuadro);
}

if (quieto.matches) raiz.classList.add('fija');
else arranca().catch((e) => {
  console.warn('Sin 3D:', e);
  raiz.classList.add('fija');
});
