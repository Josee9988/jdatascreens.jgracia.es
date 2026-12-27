// Guion del scroll. La posición t va de escena en escena: 0 inicio, 1 Arco, 2 Marea, 3 Calles, 4 datos, 5 Race, 6 final.
// De n a n + 0,6 la escena n está fija en pantalla; de n + 0,6 a n + 1 se pasa a la siguiente.
import {Color} from 'three';
import {ZONAS, type Diseno} from './pantallas';
import type {Pose} from './reloj';

export const ESCENAS = ['inicio', 'arco', 'marea', 'calles', 'datos', 'carrera', 'final'];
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
const GIRO_Y: Claves = [[0, -30], [.6, -22], [1, -13], [1.6, 11], [2, 346], [2.6, 371], [3, 706], [3.6, 730], [4, 1064], [4.6, 1072], [5, 1426], [5.6, 1450], [6, 1638], [6.6, 1646]];
const GIRO_X: Claves = [[0, 7], [1, -4], [1.6, 3], [2, -3], [2.6, 4], [3, -3], [3.6, 4], [4, -5], [4.6, -3], [5, -3], [5.6, 4], [6, 2]];
const GIRO_Z: Claves = [[0, 8], [1, 2], [2, 0], [3, 2], [4, -3], [5, 2], [6, 0]];
const LEJOS: Claves = [[0, 21.5], [1, 25.5], [1.6, 25.5], [1.8, 23], [2, 25.5], [2.6, 25.5], [2.8, 23], [3, 25.5], [3.6, 25.5], [4, 20], [4.6, 20], [5, 25.5], [5.6, 25.5], [6, 20.5]];
const LADO: Claves = [[0, 2.25], [.6, 1.8], [1, 0], [3.6, 0], [4, 1.95], [4.6, 1.95], [5, 0], [5.6, 0], [6, 1.75]];
// En el móvil el reloj va centrado y arriba: distancia y altura (parte del alto de la ventana)
const LEJOS_MOVIL: Claves = [[0, 22.5], [1, 25], [3.6, 25], [4, 30], [4.6, 30], [5, 25], [5.6, 25], [6, 27]];
const ALTO_MOVIL: Claves = [[0, .08], [1, .1], [3.6, .1], [4, .235], [4.6, .235], [5, .1], [5.6, .1], [6, .2]];
const PULSO: Claves = [[0, .30], [.6, .32], [1, .36], [1.6, .57], [2, .54], [2.6, .73], [3, .66], [3.6, .78], [4, .70], [4.6, .70], [5, .84], [5.6, .93], [5.75, .93], [6, .70]];
const ADELANTO: Claves = [[5.05, -12], [5.45, 24]];
const DISENOS: Diseno[] = ['arco', 'marea', 'calles', 'arco', 'carrera'];

export const pulso = (t: number) => curva(t, PULSO);
export const adelanto = (t: number) => curva(t, ADELANTO);
export const diseno = (t: number) => DISENOS[Math.max(0, Math.min(4, Math.floor((curva(t, GIRO_Y) + 180) / 360)))];

const rad = Math.PI / 180;
/** `compacto`: móvil o ventana vertical, con el reloj centrado arriba y el texto debajo. */
export function pose(t: number, compacto: boolean, cmAncho: number, cmAlto: number): Pose {
  const giro: Pose['giro'] = [curva(t, GIRO_X) * rad, curva(t, GIRO_Y) * rad, curva(t, GIRO_Z) * rad];
  if (compacto) return {giro, x: 0, y: cmAlto * curva(t, ALTO_MOVIL), dist: curva(t, LEJOS_MOVIL)};
  return {giro, x: curva(t, LADO) * Math.min(1.1, cmAncho / 10.6), y: 0, dist: curva(t, LEJOS)};
}

const colores = ZONAS.map((z) => new Color(z));
/** Color de la luz: el de la zona de pulso, con paso gradual entre zonas. */
export function luz(p: number, destino: Color) {
  const q = p * 5 - .5, i = Math.max(0, Math.min(3, Math.floor(q)));
  return destino.copy(colores[i]).lerp(colores[i + 1], suave(q - i, .3, .7));
}
