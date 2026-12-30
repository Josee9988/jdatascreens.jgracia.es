// Las pantallas de JData, dibujadas en un canvas con las mismas medidas y colores que la app (coordenadas de 360 x 360).

import {ingles} from './ingles';

export const ZONAS = ['#d3dbe4', '#35a7ff', '#3ddc84', '#ffb020', '#ff5a4d'];
const APAGADA = ['#63676e', '#32597b', '#33654c', '#6c552d', '#70403f'];
const RESTO = ['#8b9199', '#2c6fa3', '#328c5a', '#a2752a', '#a34a42'];
const BLANCO = '#ffffff', NEGRO = '#000000', GRIS = '#cfd4da';

export type Diseno = 'arco' | 'marea' | 'calles' | 'carrera';
export type Hueco = 'grande' | 'izquierda' | 'derecha' | 'pequeno';
export type Dato = 'ritmo' | 'medio' | 'distancia' | 'tiempo' | 'ritmoVuelta' | 'distanciaVuelta' | 'tiempoVuelta'
  | 'cadencia' | 'pulsoMedio' | 'pulsoMaximo' | 'calorias' | 'desnivel' | 'hora'
  | 'velocidad' | 'velocidadMedia' | 'velocidadVuelta'
  | 'potencia' | 'potenciaMedia' | 'altitud';
export type Parte = Hueco | 'pulso' | 'zona' | 'adelanto' | 'indicador' | 'final';

/** Etiqueta corta que enseña el reloj junto a cada dato: la misma que en la app, en cada idioma. */
export const ETIQUETA: Record<Dato, string> = ingles ? {
  ritmo: 'pace', medio: 'avg', distancia: 'km', tiempo: 'time', ritmoVuelta: 'lap', distanciaVuelta: 'lap km',
  tiempoVuelta: 'lap time', cadencia: 'spm', pulsoMedio: 'avg HR', pulsoMaximo: 'max HR', calorias: 'kcal',
  desnivel: 'm climb', hora: 'clock', velocidad: 'km/h', velocidadMedia: 'avg', velocidadVuelta: 'lap',
  potencia: 'W', potenciaMedia: 'avg W', altitud: 'm alt.',
} : {
  ritmo: 'ritmo', medio: 'medio', distancia: 'km', tiempo: 'tiempo', ritmoVuelta: 'vuelta', distanciaVuelta: 'km vuelta',
  tiempoVuelta: 't. vuelta', cadencia: 'ppm', pulsoMedio: 'pulso med.', pulsoMaximo: 'pulso máx.', calorias: 'kcal',
  desnivel: 'm subida', hora: 'hora', velocidad: 'km/h', velocidadMedia: 'media', velocidadVuelta: 'vuelta',
  potencia: 'W', potenciaMedia: 'W media', altitud: 'm alt.',
};
export const HUECOS_DE_FABRICA: Record<Hueco, Dato> = {grande: 'ritmo', izquierda: 'medio', derecha: 'tiempo', pequeno: 'distancia'};

export interface Estado {
  diseno: Diseno;
  /** Pulso como fracción del recorrido de las cinco zonas, de 0 a 1. */
  pulso: number;
  valores: Record<Dato, string>;
  huecos: Record<Hueco, Dato>;
  /** Solo Carrera: segundos por delante de la meta y tiempo final. */
  adelanto: number;
  final: string;
  /** Pantalla que entra por encima, con una ola que sube: `q` de 0 a 1. */
  entra?: {diseno: Diseno; q: number};
  /** Dato señalado: los demás bajan de intensidad según `fuerza`. */
  foco: Parte | null;
  fuerza: number;
}

export const zonaDe = (p: number) => Math.min(4, Math.max(0, Math.floor(p * 5)));
export const ppm = (p: number) => String(Math.round(95 + 95 * p));
const rad = Math.PI / 180;
type Ancla = 'left' | 'center' | 'right';

/** Ángulo, en grados, de la etiqueta de zona de cada diseño. */
export function anguloZona(d: Diseno, p: number): number {
  if (d === 'marea') return 90 - 172 * p;
  if (d === 'calles') return 112 + 138 * Math.max(0, Math.min(1, p * 5 - zonaDe(p)));
  return 150 + 240 * p;
}

class Lienzo {
  private estado!: Estado;
  constructor(readonly c: CanvasRenderingContext2D) {}

  empieza(e: Estado) {
    this.estado = e;
    const k = this.c.canvas.width / 360;
    this.c.setTransform(k, 0, 0, k, 0, 0);
    this.c.globalAlpha = 1;
    this.c.fillStyle = NEGRO;
    this.c.fillRect(0, 0, 360, 360);
  }

  /** Lo que se dibuja en `dentro` solo se ve por debajo de la ola. */
  bajoLaOla(q: number, dentro: () => void) {
    const c = this.c, y = (x: number) => 385 - 410 * q + 14 * Math.sin(x / 38 + q * 9);
    c.save();
    c.beginPath();
    c.moveTo(0, 360);
    for (let x = 0; x <= 360; x += 6) c.lineTo(x, y(x));
    c.lineTo(360, 360);
    c.clip();
    dentro();
    c.restore();
    c.globalAlpha = 1;
    c.beginPath();
    for (let x = 0; x <= 360; x += 6) c.lineTo(x, y(x));
    c.lineWidth = 5;
    c.strokeStyle = ZONAS[zonaDe(this.estado.pulso)];
    c.stroke();
  }

  /** Filo negro: el cristal repite el último píxel fuera de la pantalla. */
  borde() {
    this.c.globalAlpha = 1;
    this.c.lineWidth = 2;
    this.c.strokeStyle = NEGRO;
    this.c.strokeRect(0, 0, 360, 360);
  }

  parte(p: Parte) {
    const {foco, fuerza} = this.estado;
    this.c.globalAlpha = !foco || foco === p ? 1 : 1 - 0.68 * fuerza;
  }

  private fuente(px: number, negrita: boolean) {
    this.c.font = `${negrita ? 700 : 500} ${px}px "JData Condensed"`;
  }

  ancho(px: number, s: string, negrita = true) {
    this.fuente(px, negrita);
    return this.c.measureText(s).width;
  }

  texto(x: number, y: number, px: number, s: string, color = BLANCO, ancla: Ancla = 'center', negrita = true) {
    this.fuente(px, negrita);
    this.c.fillStyle = color;
    this.c.textAlign = 'left';
    const ancho = this.c.measureText(s).width, sube = px * (px < 114 ? .08 : .055);
    let izquierda = x - (ancla === 'center' ? ancho / 2 : ancla === 'right' ? ancho : 0);
    // La coma de los decimales va un poco más alta, como en la app, para no tocar lo de debajo
    for (const trozo of s.split(/(,)/)) {
      this.c.fillText(trozo, izquierda, trozo === ',' ? y - sube : y);
      izquierda += this.c.measureText(trozo).width;
    }
    return ancho;
  }

  rotulo(x: number, y: number, s: string, px = 26, ancla: Ancla = 'center') {
    this.texto(x, y, px, s, GRIS, ancla, false);
  }

  conUnidad(x: number, y: number, px: number, valor: string, unidad: string, pxUnidad: number, hueco = 5) {
    const a = this.ancho(px, valor), w = a + hueco + this.ancho(pxUnidad, unidad, false);
    this.texto(x - w / 2, y, px, valor, BLANCO, 'left');
    this.rotulo(x - w / 2 + a + hueco, y, unidad, pxUnidad, 'left');
  }

  arco(r: number, w: number, a0: number, a1: number, color: string) {
    if (a1 - a0 < 0.05) return;
    this.c.beginPath();
    this.c.arc(180, 180, r, a0 * rad, a1 * rad);
    this.c.lineWidth = w;
    this.c.strokeStyle = color;
    this.c.stroke();
  }

  punto(r: number, a: number): [number, number] {
    return [180 + r * Math.cos(a * rad), 180 + r * Math.sin(a * rad)];
  }

  marca(a: number, r0: number, r1: number, borde = true) {
    for (const [w, color] of borde ? [[8, NEGRO], [4, BLANCO]] as const : [[4, BLANCO]] as const) {
      this.c.beginPath();
      this.c.moveTo(...this.punto(r0, a));
      this.c.lineTo(...this.punto(r1, a));
      this.c.lineWidth = w;
      this.c.strokeStyle = color;
      this.c.stroke();
    }
  }

  disco(x: number, y: number, r: number, color: string) {
    this.c.beginPath();
    this.c.arc(x, y, r, 0, 2 * Math.PI);
    this.c.fillStyle = color;
    this.c.fill();
  }

  chapa(a: number, r: number, zona: number) {
    const [x, y] = this.punto(r, a);
    this.disco(x, y, 22, NEGRO);
    this.disco(x, y, 18, ZONAS[zona]);
    this.texto(x, y + 10, 30, `Z${zona + 1}`, NEGRO);
  }

  corazon(x: number, y: number, k: number, color: string) {
    const c = this.c, f = (a: number, b: number) => [x + a * k, y + b * k] as [number, number];
    c.beginPath();
    c.moveTo(...f(12, 21));
    c.bezierCurveTo(...f(5, 15), ...f(2, 11.5), ...f(2, 7.5));
    c.lineTo(...f(12, 7.6));
    c.lineTo(...f(22, 7.5));
    c.bezierCurveTo(...f(22, 11.5), ...f(19, 15), ...f(12, 21));
    c.fillStyle = color;
    c.fill();
    for (const cx of [7, 17]) this.disco(x + cx * k, y + 7.5 * k, 5 * k, color);
  }
}

const HOLGURA = 0.0065;

function dial(s: Lienzo, p: number) {
  const z = zonaDe(p), ang = (t: number) => 150 + 240 * t;
  s.parte('zona');
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5 + (i ? HOLGURA : 0), t1 = (i + 1) / 5 - (i < 4 ? HOLGURA : 0), w = i === z ? 20 : 8;
    s.arco(178 - w / 2, w, ang(t0), ang(t1), i === z ? RESTO[i] : APAGADA[i]);
    if (p > t0) s.arco(178 - w / 2, w, ang(t0), ang(Math.min(p, t1)), ZONAS[i]);
  }
  s.marca(ang(z / 5), 155, 178);
  s.marca(ang((z + 1) / 5), 155, 178);
  s.chapa(ang(p), 161, z);
}

function arco(s: Lienzo, e: Estado) {
  const {valores: v, huecos: h} = e, color = ZONAS[zonaDe(e.pulso)];
  dial(s, e.pulso);
  s.parte('pequeno');
  s.conUnidad(180, 88, 54, v[h.pequeno], ETIQUETA[h.pequeno], 28);
  s.parte('grande');
  if (h.grande === 'ritmo') s.texto(180, 195, 140, v.ritmo);
  else if (h.grande === 'velocidad') s.texto(180, 195, 140, v.velocidad);
  else {
    s.rotulo(180, 117, ETIQUETA[h.grande]);
    s.texto(180, 195, 100, v[h.grande]);
  }
  for (const [parte, x] of [['izquierda', 113], ['derecha', 242]] as const) {
    s.parte(parte);
    const valor = v[h[parte]];
    s.texto(x, 256, valor.length < 6 ? 62 : 48, valor);
    s.rotulo(x, 280, ETIQUETA[h[parte]]);
  }
  s.parte('pulso');
  s.corazon(118, 293, 1.75, color);
  s.texto(166, 340, 70, ppm(e.pulso), color, 'left');
}

function marea(s: Lienzo, e: Estado) {
  const {valores: v, huecos: h, pulso: p} = e, z = zonaDe(p), g = 0.009;
  s.parte('zona');
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5 + (i ? g : 0), t1 = (i + 1) / 5 - (i < 4 ? g : 0), w = i === z ? 20 : 8;
    const tramo = (a: number, b: number, color: string) => {
      s.arco(178 - w / 2, w, 90 - 172 * b, 90 - 172 * a, color);
      s.arco(178 - w / 2, w, 90 + 172 * a, 90 + 172 * b, color);
    };
    tramo(t0, t1, i === z ? RESTO[i] : APAGADA[i]);
    if (p > t0) tramo(t0, Math.min(p, t1), ZONAS[i]);
  }
  for (const i of [z, z + 1]) if (i) {
    s.marca(90 - 172 * i / 5, 155, 179);
    s.marca(90 + 172 * i / 5, 155, 179);
  }
  s.chapa(90 - 172 * p, 161, z);
  s.parte('pulso');
  s.corazon(127, 55.2, 52 / 42, ZONAS[z]);
  s.texto(162.4, 88, 52, ppm(p), ZONAS[z], 'left');
  s.parte('grande');
  s.texto(180, 188, 130, v[h.grande]);
  for (const [parte, x] of [['izquierda', 113], ['derecha', 245]] as const) {
    s.parte(parte);
    const valor = v[h[parte]];
    s.texto(x, 245, valor.length < 6 ? 56 : 44, valor);
    s.rotulo(x, 267, ETIQUETA[h[parte]], 24);
  }
  s.parte('pequeno');
  s.conUnidad(180, 307, 44, v[h.pequeno], ETIQUETA[h.pequeno], 24, 4);
}

function calles(s: Lienzo, e: Estado) {
  const {valores: v, huecos: h, pulso: p} = e, z = zonaDe(p), a0 = 112, giro = 138;
  const lleno = (i: number) => Math.max(0, Math.min(1, p * 5 - i));
  let borde = 178, rz = 0;
  s.parte('zona');
  for (let i = 4; i >= 0; i--) {
    const w = i === z ? 18 : 7, r = borde - w / 2;
    borde -= w + 3.5;
    if (i === z) rz = r;
    s.arco(r, w, a0, a0 + giro, i === z ? RESTO[i] : APAGADA[i]);
    s.arco(r, w, a0, a0 + giro * lleno(i), ZONAS[i]);
  }
  s.marca(a0, rz - 11, rz + 11, false);
  s.marca(a0 + giro, rz - 11, rz + 11, false);
  s.chapa(a0 + giro * lleno(z), Math.min(rz, 158), z);
  s.parte('pulso');
  s.corazon(167, 46.7, 56 / 42, ZONAS[z]);
  s.texto(205, 82, 56, ppm(p), ZONAS[z], 'left');
  s.parte('grande');
  s.texto(336, 184, v[h.grande].length < 5 ? 132 : 118, v[h.grande], BLANCO, 'right');
  for (const [parte, x, y, px] of [['izquierda', 330, 236, 52], ['derecha', 314, 283, 48], ['pequeno', 282, 329, 46]] as const) {
    s.parte(parte);
    const a = s.texto(x, y, px, v[h[parte]], BLANCO, 'right');
    s.rotulo(x - a - 8, y, ETIQUETA[h[parte]], 24, 'right');
  }
}

function carrera(s: Lienzo, e: Estado) {
  const {valores: v} = e, color = ZONAS[zonaDe(e.pulso)], bien = e.adelanto >= 0 ? ZONAS[2] : ZONAS[4];
  dial(s, e.pulso);
  s.parte('pequeno');
  s.conUnidad(180, 82, 46, v.distancia, 'km', 25, 4);
  s.parte('grande');
  s.texto(180, 168, 114, v.ritmo);
  s.parte('izquierda');
  s.texto(110, 217, 50, v.medio);
  s.rotulo(110, 238, ETIQUETA.medio, 23);
  s.parte('derecha');
  s.texto(246, 217, v.tiempo.length < 6 ? 50 : 44, v.tiempo);
  s.rotulo(246, 238, ETIQUETA.tiempo, 23);
  s.parte('pulso');
  s.corazon(69.8, 250.8, 48 / 42, color);
  s.texto(101.4, 281, 48, ppm(e.pulso), color, 'left');
  s.parte('final');
  s.texto(242, 281, 46, e.final);
  s.rotulo(242, 301, ingles ? 'finish' : 'final', 23);
  s.parte('adelanto');
  const n = Math.round(Math.abs(e.adelanto));
  s.texto(168, 329, 44, `${e.adelanto >= 0 ? '+' : '-'}${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, bien);
  s.parte('indicador');
  const a = 90 - 31 * Math.max(-1, Math.min(1, e.adelanto / 60));
  s.arco(171, 12, 59, 121, '#3a3f46');
  s.arco(171, 12, Math.min(90, a), Math.max(90, a), bien);
  s.marca(90, 160, 179, false);
  const [x, y] = s.punto(171, a);
  s.disco(x, y, 11, NEGRO);
  s.disco(x, y, 7, bien);
}

const DISENOS = {arco, marea, calles, carrera};

export function creaPantalla(canvas: HTMLCanvasElement) {
  const lienzo = new Lienzo(canvas.getContext('2d', {alpha: false})!);
  return (e: Estado) => {
    lienzo.empieza(e);
    DISENOS[e.diseno](lienzo, e);
    if (e.entra) {
      const {diseno, q} = e.entra;
      lienzo.bajoLaOla(q, () => {
        lienzo.empieza(e);
        DISENOS[diseno](lienzo, e);
      });
    }
    lienzo.borde();
  };
}
