// Datos de ejemplo que enseña el reloj y la elección de "19 datos. Tú eliges."
import {ingles} from './ingles';
import {ETIQUETA, HUECOS_DE_FABRICA, type Dato, type Hueco} from './pantallas';

export const reloj = (seg: number) => {
  const h = Math.floor(seg / 3600), m = Math.floor(seg / 60) % 60, s = String(Math.floor(seg) % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};
const coma = (n: number) => ingles ? n.toFixed(2) : n.toFixed(2).replace('.', ',');
const decimas = (n: number) => ingles ? n.toFixed(1) : n.toFixed(1).replace('.', ',');
const RITMO = [292, 291, 289, 288, 288, 287, 286, 288, 290, 291, 289, 287];

export function valores(seg: number, carrera = false): Record<Dato, string> {
  const k = Math.floor(seg), r = RITMO[Math.floor(k / 2) % 12], ritmo = carrera ? r - 36 : r;
  return {
    ritmo: reloj(ritmo), medio: carrera ? '4:14' : '4:56', distancia: coma((carrera ? 12.31 : 8.33) + seg / ritmo),
    tiempo: reloj((carrera ? 3120 : 2470) + k), ritmoVuelta: '4:41', distanciaVuelta: coma(.52 + seg / ritmo),
    tiempoVuelta: reloj(150 + k), cadencia: String(174 + k % 3), pulsoMedio: '151', pulsoMaximo: '176', calorias: String(612 + Math.floor(k / 6)),
    desnivel: '128', hora: '8:42',
    // Las de una salida en bici
    velocidad: decimas(32.4 + (290 - r) * .3), velocidadMedia: decimas(28.6), velocidadVuelta: decimas(30.1),
    potencia: String(238 + (290 - r) * 3), potenciaMedia: '198', altitud: '645',
  };
}

export const huecos: Record<Hueco, Dato> = {...HUECOS_DE_FABRICA};
const botones = [...document.querySelectorAll<HTMLButtonElement>('.elige button')];
const radios = document.querySelector<HTMLFieldSetElement>('.huecos')!;
const aviso = document.querySelector<HTMLElement>('#aviso')!;
const actual = () => radios.querySelector<HTMLInputElement>('input:checked')!;
const marca = () => botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dato === huecos[actual().value as Hueco])));
let elegido = false, paso = 4, siguiente = 0;

/** Los botones cambian el reloj de verdad. `cambia` se llama con cada elección. */
export function eligeDatos(cambia: () => void) {
  botones.forEach((b) => b.addEventListener('click', () => {
    const dato = b.dataset.dato as Dato;
    elegido = true;
    huecos[actual().value as Hueco] = dato;
    const hueco = actual().parentElement!.textContent!.trim(), enseña = `${valores(270)[dato]} ${ETIQUETA[dato].replace(/\.$/, '')}`;
    aviso.textContent = ingles ? `${hueco} slot: ${b.textContent}. The watch shows ${enseña}.` : `Hueco ${hueco.toLowerCase()}: ${b.textContent}. El reloj enseña ${enseña}.`;
    marca();
    cambia();
  }));
  radios.addEventListener('change', marca);
  // Quien llega con el teclado o el ratón manda: se acaba el repaso automático
  document.querySelector('#datos')!.addEventListener('focusin', () => elegido = true);
  marca();
}

/** Mientras nadie toque nada, el hueco grande va pasando por todos los datos. */
export function repasa(ahora: number) {
  if (elegido || ahora < siguiente) return;
  siguiente = ahora + 1100;
  huecos.grande = botones[paso++ % botones.length].dataset.dato as Dato;
  marca();
}
