// Guion del scroll. La posición t va de escena en escena: 0 inicio, 1 Arco, 2 Race, 3 Marea, 4 Calles, 5 datos, 6 final.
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

// Cada cambio de pantalla es una vuelta entera, y la pantalla cambia cuando el reloj está de espaldas.
// En la última vuelta se para un poco en el dorso grabado y acaba de frente, con Race.
const GIRO_Y: Claves = [[0, -30], [.6, -22], [1, -13], [1.6, 11], [2, 346], [2.6, 371], [3, 706], [3.6, 730], [4, 1066], [4.6, 1090], [5, 1424], [5.6, 1432], [5.76, 1637], [5.87, 1650], [6, 1788], [6.6, 1808]];
const GIRO_X: Claves = [[0, 7], [1, -4], [1.6, 3], [2, -3], [2.6, 4], [3, -3], [3.6, 4], [4, -3], [4.6, 4], [5, -5], [5.6, -3], [6, 2]];
const GIRO_Z: Claves = [[0, 8], [1, 2], [2, 0], [3, 2], [4, 1], [5, -3], [6, 0]];
const LEJOS: Claves = [[0, 21.5], [1, 25.5], [1.6, 25.5], [1.8, 23], [2, 25.5], [2.6, 25.5], [2.8, 23], [3, 25.5], [3.6, 25.5], [3.8, 23], [4, 25.5], [4.6, 25.5], [5, 20], [5.6, 20], [6, 20.5]];
const LADO: Claves = [[0, 2.25], [.6, 1.8], [1, 0], [4.6, 0], [5, 1.95], [5.6, 1.95], [6, 1.75]];
const PULSO: Claves = [[0, .30], [.6, .32], [1, .36], [1.6, .57], [2, .84], [2.6, .93], [3, .54], [3.6, .73], [4, .66], [4.6, .78], [5, .70], [5.6, .70], [6, .88], [6.6, .93]];
const ADELANTO: Claves = [[2.05, -12], [2.45, 24]];
const DISENOS: Diseno[] = ['arco', 'carrera', 'marea', 'calles', 'arco', 'carrera'];

export const pulso = (t: number) => curva(t, PULSO);
export const adelanto = (t: number) => curva(t, ADELANTO);
export const diseno = (t: number) => DISENOS[Math.max(0, Math.min(DISENOS.length - 1, Math.floor((curva(t, GIRO_Y) + 180) / 360)))];

const rad = Math.PI / 180;
/** Distancia y altura del reloj en una escena, para llenar el hueco que deja el texto. */
export interface Encaje {dist: number; y: number}

/** `cerca`: distancia mínima, para que en ventanas muy bajas el reloj no se meta bajo la cabecera. Con `encajes` (ventanas verticales) el reloj va centrado en su hueco; sin ellos, en el sitio del guion. */
export function pose(t: number, encajes: Encaje[] | null, cmAncho: number, cerca = 0): Pose {
  const giro: Pose['giro'] = [curva(t, GIRO_X) * rad, curva(t, GIRO_Y) * rad, curva(t, GIRO_Z) * rad];
  if (encajes) {
    const i = Math.min(encajes.length - 1, Math.floor(t)), a = encajes[i], b = encajes[i + 1] ?? a, q = suave(t, i + FIJA, i + 1);
    return {giro, x: 0, y: a.y + (b.y - a.y) * q, dist: a.dist + (b.dist - a.dist) * q};
  }
  return {giro, x: curva(t, LADO) * Math.min(1.1, cmAncho / 10.6), y: 0, dist: Math.max(cerca, curva(t, LEJOS))};
}

const colores = ZONAS.map((z) => new Color(z));
/** Color de la luz: el de la zona de pulso, con paso gradual entre zonas. */
export function luz(p: number, destino: Color) {
  const q = p * 5 - .5, i = Math.max(0, Math.min(3, Math.floor(q)));
  return destino.copy(colores[i]).lerp(colores[i + 1], suave(q - i, .3, .7));
}
