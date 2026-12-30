// La versión con fotos: solo hay que dibujar la esfera de "19 datos. Tú eliges."
import {eligeDatos, huecos, valores} from './datos';
import {creaPantalla} from './pantallas';

export async function esfera() {
  // Si la letra no llega, se dibuja con la del sistema
  await Promise.all(['700', '500'].map((w) => document.fonts.load(`${w} 40px "JData Condensed"`))).catch(() => {});
  const dibuja = creaPantalla(document.querySelector<HTMLCanvasElement>('#esfera')!);
  const pinta = () => dibuja({diseno: 'arco', pulso: .7, valores: valores(270), huecos, adelanto: 0, final: '', foco: null, fuerza: 0});
  eligeDatos(pinta);
  pinta();
}
