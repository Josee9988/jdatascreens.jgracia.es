// Guion del scroll. La posición t va de escena en escena: 0 inicio, 1 Arco, 2 Carrera, 3 Marea, 4 Calles, 5 datos, 6 final.
// De n a n + 0,6 la escena n está fija en pantalla; de n + 0,6 a n + 1 se pasa a la siguiente.
import {Color} from 'three';
import {ZONAS, type Diseno} from './pantallas';
import type {Pose} from './reloj';

export const ESCENAS = ['inicio', 'arco', 'carrera', 'marea', 'calles', 'datos', 'final'];
export const FIJA = 0.6;
type Claves = [t: number, valor: number][];

export function suave(t: number, a = 0, b = 1) {
  const q = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return q * q * q * (q * (6 * q - 15) + 10);
}

/** Curva suave por los puntos, sin pasarse de ninguno (Hermite monótona). La misma del vídeo. */
export function curva(t: number, k: Claves) {
  const n = k.length;
  if (t <= k[0][0]) return k[0][1];
  if (t >= k[n - 1][0]) return k[n - 1][1];
  const d = (i: number) => (k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]);
  const m = (i: number) => {
    if (i === 0 || i === n - 1) return 0;
    const a = d(i - 1), b = d(i);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  const i = k.findIndex((_, j) => t <= k[j + 1][0]);
  const [t0, a] = k[i], [t1, c] = k[i + 1], h = t1 - t0, q = (t - t0) / h;
  return (2 * q ** 3 - 3 * q * q + 1) * a + (q ** 3 - 2 * q * q + q) * h * m(i) + (3 * q * q - 2 * q ** 3) * c + (q ** 3 - q * q) * h * m(i + 1);
}

// En cada escena el reloj gira un poco; los cambios de pantalla los pone `cambio`.
// Solo el último es una vuelta entera: se para un poco en el dorso grabado y acaba de frente, con Carrera.
const GIRO_Y: Claves = [[0, -30], [.6, -22], [1, -13], [1.6, 11], [2, -14], [2.6, 11], [3, -14], [3.6, 10], [4, -14], [4.6, 10], [5, -16], [5.6, -8], [5.76, 197], [5.87, 210], [6, 348], [6.6, 368]];
const GIRO_X: Claves = [[0, 7], [1, -4], [1.6, 3], [2, -3], [2.6, 4], [3, -3], [3.6, 4], [4, -3], [4.6, 4], [5, -5], [5.6, -3], [6, 2]];
const GIRO_Z: Claves = [[0, 8], [1, 2], [2, 0], [3, 2], [4, 1], [5, -3], [6, 0]];
const LEJOS: Claves = [[0, 21.5], [1, 25.5], [4.6, 25.5], [5, 20], [5.6, 20], [6, 20.5]];
const LADO: Claves = [[0, 2.25], [.6, 1.8], [1, 0], [4.6, 0], [5, 1.95], [5.6, 1.95], [6, 1.75]];
const PULSO: Claves = [[0, .30], [.6, .32], [1, .36], [1.6, .57], [2, .84], [2.6, .93], [3, .54], [3.6, .73], [4, .66], [4.6, .78], [5, .70], [5.6, .70], [6, .88], [6.6, .93]];
const ADELANTO: Claves = [[2.05, -12], [2.45, 24]];
const DISENOS: Diseno[] = ['arco', 'arco', 'carrera', 'marea', 'calles', 'arco', 'carrera'];

export const pulso = (t: number) => curva(t, PULSO);
export const adelanto = (t: number) => curva(t, ADELANTO);
/** La pantalla cambia a mitad de camino entre dos escenas, cuando no se ve. */
export const diseno = (t: number) => DISENOS[Math.max(0, Math.min(6, Math.floor(t + .2)))];
/** De Marea a Calles el cambio sí se ve: una ola sube por la pantalla. De 0 a 1. */
export const ola = (t: number) => suave(t, 3.7, 3.9);

const rad = Math.PI / 180;
/** Distancia y altura del reloj en una escena, para llenar el hueco que deja el texto. */
export interface Encaje {dist: number; y: number}

/** Movimiento propio de cada cambio de pantalla, para que ninguno se repita: giros en grados y cuánto se acerca la cámara. */
function cambio(t: number) {
  const i = Math.floor(t), ida = Math.sin(Math.PI * (t - i - FIJA) / (1 - FIJA)) ** 2; // sale y vuelve, sin pararse en medio
  if (t - i > FIJA) {
    if (i === 1) return {x: 100 * ida, y: 0, z: 0, lejos: 1 + .1 * ida}; // baja la muñeca y la vuelve a subir
    if (i === 2) return {x: 0, y: -92 * ida, z: 0, lejos: 1}; // se pone de canto y vuelve
    if (i === 3) return {x: 0, y: 0, z: -9 * ida, lejos: 1 - .4 * ida}; // la cámara se acerca y cambia la pantalla
    if (i === 4) return {x: 10 * ida, y: 91 * ida, z: 16 * ida, lejos: 1 - .3 * ida}; // pasa de lado, cerca de los botones
  }
  return {x: 0, y: 0, z: 0, lejos: 1};
}

/** `cerca`: distancia mínima, para que en ventanas muy bajas el reloj no se meta bajo la cabecera. Con `encajes` (ventanas verticales) el reloj va centrado en su hueco; sin ellos, en el sitio del guion. */
export function pose(t: number, encajes: Encaje[] | null, cmAncho: number, cerca = 0): Pose {
  const c = cambio(t), giro: Pose['giro'] = [(curva(t, GIRO_X) + c.x) * rad, (curva(t, GIRO_Y) + c.y) * rad, (curva(t, GIRO_Z) + c.z) * rad];
  if (encajes) {
    const i = Math.min(encajes.length - 1, Math.floor(t)), a = encajes[i], b = encajes[i + 1] ?? a, q = suave(t, i + FIJA, i + 1);
    return {giro, x: 0, y: a.y + (b.y - a.y) * q, dist: (a.dist + (b.dist - a.dist) * q) * c.lejos};
  }
  return {giro, x: curva(t, LADO) * Math.min(1.1, cmAncho / 10.6), y: 0, dist: Math.max(cerca, curva(t, LEJOS)) * c.lejos};
}

const colores = ZONAS.map((z) => new Color(z));
/** Color de la luz: el de la zona de pulso, con paso gradual entre zonas. */
export function luz(p: number, destino: Color) {
  const q = p * 5 - .5, i = Math.max(0, Math.min(3, Math.floor(q)));
  return destino.copy(colores[i]).lerp(colores[i + 1], suave(q - i, .3, .7));
}
