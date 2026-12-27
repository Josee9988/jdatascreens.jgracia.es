import {ARCHIVOS, IGUALES, TEXTOS} from './en.ts';

const limpia = (s: string) => s.replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
const ATRIBUTOS = /\b(aria-label|alt|title)="([^"]+)"/g;
const META = /<meta (?:name="description"|property="og:(?:title|description|image:alt)") content="([^"]+)"/;

/** Pasa al inglés la página ya montada. Falla si queda algún texto sin traducir. */
export function traduce(html: string, url: string) {
  const faltan = new Set<string>(), usados = new Set<string>();
  const texto = (s: string) => {
    const clave = limpia(s);
    if (!/\p{L}/u.test(clave) || IGUALES.has(clave)) return s;
    if (!(clave in TEXTOS)) {
      faltan.add(clave);
      return s;
    }
    usados.add(clave);
    return s.match(/^\s*/)![0] + TEXTOS[clave] + s.match(/\s*$/)![0];
  };
  const salida = html.split(/(<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>)/).map((trozo, i) => {
    if (i % 2 === 0) return trozo && texto(trozo);
    if (/^<(!--|script|style)/.test(trozo)) return trozo;
    const meta = trozo.match(META);
    if (meta) trozo = trozo.replace(meta[1], () => texto(meta[1]));
    return trozo.replace(ATRIBUTOS, (_, nombre, valor) => `${nombre}="${texto(valor).replaceAll('&nbsp;', ' ')}"`);
  }).join('');
  if (faltan.size) throw new Error(`Sin traducir en i18n/en.ts:\n- ${[...faltan].join('\n- ')}`);

  let en = salida
    .replace('<html lang="es"', '<html lang="en"')
    .replace(/<script data-solo="es">[\s\S]*?<\/script>\s*/, '')
    .replace(`<link rel="canonical" href="${url}/">`, `<link rel="canonical" href="${url}/en/">`)
    .replace(`property="og:url" content="${url}/"`, `property="og:url" content="${url}/en/"`)
    .replace('property="og:locale" content="es_ES"', 'property="og:locale" content="en_GB"')
    .replace('property="og:locale:alternate" content="en_GB"', 'property="og:locale:alternate" content="es_ES"')
    .replace(' aria-current="true"', '')
    .replace('href="/en/" lang="en"', 'href="/en/" lang="en" aria-current="true"');
  for (const [es, ingles] of Object.entries(ARCHIVOS)) en = en.replaceAll(es, ingles);
  return {html: en, sobran: Object.keys(TEXTOS).filter((t) => !usados.has(t))};
}
