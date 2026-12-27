// El reloj en 3D: modelo, materiales, luces de estudio y fondo. Mismas proporciones y luces que el vídeo.
import {
  BackSide, CanvasTexture, Color, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, NeutralToneMapping, NoColorSpace, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping,
  Scene, ShaderChunk, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import {leeModelo} from './modelo';

const LARGO_CORREA = 130.33; // mm, lo imprime modelo/exporta.py
const PASO_RANURA = 2 * Math.PI / 5.2; // mm entre ranuras de la correa

/**
 * Luces. El entorno se calcula una sola vez y guarda un grupo de focos en cada canal:
 * rojo = tiras blancas, verde = focos con el color de la zona, azul = relleno.
 * El sombreador les pone color e intensidad, así la luz cambia de zona sin recalcular nada.
 */
const luces = {
  uBlanca: {value: new Color('#eaf1ff')},
  uZona: {value: new Color('#35a7ff')},
  uRelleno: {value: new Color('#ffffff')},
};

function entorno(renderer: WebGLRenderer) {
  const estudio = new Scene();
  const foco = (x: number, y: number, z: number, mira: [number, number, number], ancho: number, alto: number, canal: 0 | 1 | 2, luz: number) => {
    const color = new Color().fromArray([0, 1, 2].map((c) => c === canal ? luz : 0));
    const m = new Mesh(new PlaneGeometry(ancho, alto), new MeshBasicMaterial({color, side: DoubleSide}));
    m.position.set(x, y, z);
    m.lookAt(...mira);
    estudio.add(m);
  };
  foco(-11, 4, 4, [0, 0, 0], 2.2, 16, 0, 8.1);
  foco(11, 2, 1.5, [0, 0, -.5], 2, 16, 0, 10.9);
  foco(0, 12, 1, [0, 0, -1], 14, 3, 0, 6.8);
  foco(0, 7, -12, [0, 0, -2], 12, 2, 0, 9.3);
  foco(-8, -7, -3, [0, -1, -1], 2, 9, 1, 12.4);
  foco(8, -7, -4, [0, -1, -1], 2, 9, 1, 9.2);
  foco(-6, 7, 15, [0, 0, 0], 7, 7, 2, 7.1);
  foco(5, -8, 12, [0, 0, -1], 6, 6, 2, 3.4);
  estudio.add(new Mesh(new SphereGeometry(60), new MeshBasicMaterial({color: new Color(.012, .012, .02), side: BackSide})));
  const pmrem = new PMREMGenerator(renderer);
  const {texture} = pmrem.fromScene(estudio, 0.02, .1, 100);
  pmrem.dispose();
  return texture;
}

// El relleno solo da luz difusa, como en el vídeo: los reflejos quedan limpios
const [difusa, reflejo] = ShaderChunk.envmap_physical_pars_fragment.split('vec3 getIBLRadiance');
const ENTORNO = difusa.replaceAll('envMapColor.rgb', 'focos(envMapColor.rgb)') + 'vec3 getIBLRadiance'
  + reflejo.replaceAll('envMapColor.rgb', 'focos(vec3(envMapColor.rg, 0.))');

function material(opciones: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) {
  const m = new MeshPhysicalMaterial({vertexColors: true, ...opciones});
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luces);
    s.fragmentShader = s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', () => `
        uniform vec3 uBlanca, uZona, uRelleno;
        vec3 focos(vec3 c) { return c.r * uBlanca + c.g * uZona + c.b * uRelleno; }
        ${ENTORNO}`)
      .replace('#include <color_fragment>', '')
      // Oclusión horneada en los vértices: apaga la luz difusa y también los reflejos en los huecos
      .replace('#include <lights_fragment_maps>', () => `
        #include <lights_fragment_maps>
        irradiance *= vColor.r;
        radiance *= smoothstep(.08, .75, vColor.r);`);
  };
  return m;
}

function lienzo(ancho: number, alto = ancho) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return [c, c.getContext('2d')!] as const;
}

/** Ranuras diagonales de la silicona, como mapa de normales de un solo paso que se repite a lo largo. */
function ranuras() {
  const w = 1024, h = 64, [c, ctx] = lienzo(w, h), im = ctx.createImageData(w, h);
  // Alturas con una fila y una columna de más por lado, para restar vecinos
  const fila = w + 2, alturas = new Float32Array(fila * (h + 2));
  for (let i = 0; i < fila; i++) {
    const x = ((i - 1) / w - .5) * 17.5, mascara = Math.min(1, Math.max(0, (6.4 - Math.abs(x)) * 2));
    if (mascara) for (let j = 0; j < h + 2; j++) alturas[j * fila + i] = -mascara * ((Math.sin(3 * x + 2 * Math.PI * (j - 1) / h) * .5 + .5) ** 3) * .15;
  }
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
    const a = (j + 1) * fila + i + 1;
    const dx = (alturas[a + 1] - alturas[a - 1]) * w / 35, dy = (alturas[a + fila] - alturas[a - fila]) * h / (2 * PASO_RANURA), n = 127.5 / Math.hypot(dx, dy, 1);
    im.data[k] = 127.5 - dx * n;
    im.data[k + 1] = 127.5 - dy * n;
    im.data[k + 2] = 127.5 + n;
    im.data[k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = NoColorSpace;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1, LARGO_CORREA / PASO_RANURA);
  return t;
}

/** Las tres calles de la J del logo, en una cuadrícula de 60 x 60. */
export function calleJ(c: CanvasRenderingContext2D, i: number) {
  const r = [24, 16.2, 8.4][i] - 3.1;
  c.beginPath();
  c.moveTo(30 + r, 4);
  c.lineTo(30 + r, 32.5);
  c.arc(30, 32.5, r, 0, Math.PI);
  c.lineWidth = 6.2;
  c.stroke();
}

/** Grabado del dorso (27 mm de lado): la J, la dirección y el aro. Devuelve el color y la máscara de relieve. */
function grabado(web: string) {
  const n = 2048, k = n / 27;
  const pinta = (fondo: string, tinta: string) => {
    const [c, ctx] = lienzo(n);
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = ctx.strokeStyle = tinta;
    ctx.save();
    ctx.translate(n / 2 - 30 * k * .105, n / 2 - 7.6 * k);
    ctx.scale(k * .105, k * .105);
    for (let i = 0; i < 3; i++) calleJ(ctx, i);
    ctx.restore();
    ctx.font = `500 ${2.75 * k}px "JData Condensed"`;
    ctx.letterSpacing = `${.13 * k}px`;
    ctx.textAlign = 'center';
    ctx.fillText(web, n / 2, n / 2 + 3 * k);
    ctx.beginPath();
    ctx.arc(n / 2, n / 2, n / 2 - .6 * k, 0, 2 * Math.PI);
    ctx.lineWidth = .11 * k;
    ctx.stroke();
    const t = new CanvasTexture(c);
    t.flipY = false;
    t.anisotropy = 8;
    return t;
  };
  const color = pinta('#2e3136', '#9aa1aa'), relieve = pinta('#fff', '#000');
  color.colorSpace = SRGBColorSpace;
  return {map: color, bumpMap: relieve, bumpScale: .7};
}

const FONDO = new ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {uZona: luces.uZona, uCentro: {value: new Vector2(.5, .5)}, uAspecto: {value: 1}, uLuz: {value: 1}},
  vertexShader: 'varying vec2 vP; void main() { vP = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: /* glsl */`
    varying vec2 vP;
    uniform vec3 uZona; uniform vec2 uCentro; uniform float uAspecto, uLuz;
    float ruido(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      vec2 d = (vP - uCentro) * vec2(min(uAspecto, 1.6), 1.);
      float halo = exp(-dot(d, d) * 3.2), suelo = smoothstep(.75, -.15, vP.y);
      vec3 c = vec3(.0009, .0014, .0032) + vec3(.0012, .0032, .0095) * halo;
      c += uZona * (.005 * exp(-dot(d, d) * 5.) + .024 * suelo * suelo) * uLuz;
      c = pow(c, vec3(1. / 2.2));
      gl_FragColor = vec4(c + (ruido(gl_FragCoord.xy) - .5) / 200., 1.);
    }`,
});

export interface Pose {giro: [number, number, number]; x: number; y: number; dist: number}

/** Deja que el navegador atienda el scroll y los toques entre un paso y otro de la preparación. */
const respira = () => new Promise<void>((r) => setTimeout(r));

export async function creaReloj(context: WebGL2RenderingContext, modelo: Promise<Response>, pantalla: HTMLCanvasElement, web: string, movil: boolean) {
  const renderer = new WebGLRenderer({canvas: context.canvas, context});
  renderer.toneMapping = NeutralToneMapping;
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // en la web publicada no se para a preguntarlo
  await respira();

  const textura = new CanvasTexture(pantalla);
  textura.flipY = false;
  textura.colorSpace = SRGBColorSpace;
  textura.minFilter = LinearMipmapLinearFilter;
  textura.magFilter = LinearFilter;
  textura.anisotropy = Math.min(movil ? 4 : 8, renderer.capabilities.getMaxAnisotropy());

  const materiales: Record<string, MeshPhysicalMaterial> = {
    Caja: material({color: '#2e3136', roughness: .38}),
    Bisel: material({color: '#3a3e44', roughness: .22, metalness: .8}),
    Botones: material({color: '#6f747b', roughness: .24, metalness: 1}),
    Junta: material({color: '#050506', roughness: .6}),
    Acento: material({color: '#ffb020', roughness: .5}),
    Dorso: material({flatShading: true, roughness: .36, metalness: .35, ...grabado(web)}),
    Correa: material({color: '#1f2124', roughness: .5, normalMap: ranuras()}),
    Cristal: material({
      color: '#020203', roughness: .05, specularIntensity: .3, emissive: '#ffffff', emissiveIntensity: 1.12, emissiveMap: textura,
    }),
  };

  await respira();
  const escena = new Scene(), reloj = new Group();
  escena.environment = entorno(renderer);
  await respira();
  reloj.add(await leeModelo(await modelo, materiales));
  reloj.rotation.order = 'ZYX'; // el mismo orden de giro que en Blender
  escena.add(reloj);
  const fondo = new Mesh(new PlaneGeometry(2, 2), FONDO);
  fondo.frustumCulled = false;
  fondo.renderOrder = -1;
  escena.add(fondo);

  const camara = new PerspectiveCamera(14, 1, 4, 300);
  let ancho = 1, alto = 1;
  const v = new Vector3();

  // Los sombreadores se compilan en segundo plano y las texturas suben de una en una, para no bloquear la página
  await renderer.compileAsync(escena, camara);
  for (const p of renderer.info.programs ?? []) {
    p.getUniforms();
    await respira();
  }
  for (const {map, bumpMap, normalMap} of Object.values(materiales)) for (const t of [map, bumpMap, normalMap]) {
    if (!t) continue;
    renderer.initTexture(t);
    await respira();
  }

  return {
    textura,
    /** `visible`: centímetros mínimos que deben caber a lo ancho a 25 cm de distancia. */
    mide(w: number, h: number, visible: number) {
      [ancho, alto] = [w, h];
      renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, movil ? 1.75 : 2));
      camara.aspect = w / h;
      const cm = Math.max(5.96, visible / camara.aspect);
      camara.fov = 2 * Math.atan(cm / 50) * 180 / Math.PI;
      camara.updateProjectionMatrix();
      FONDO.uniforms.uAspecto.value = camara.aspect;
      return {cmAlto: cm, cmAncho: cm * camara.aspect};
    },
    coloca(p: Pose) {
      reloj.rotation.set(p.giro[0], p.giro[1], p.giro[2]);
      reloj.position.set(p.x, p.y, 0);
      camara.position.z = p.dist;
      reloj.updateMatrixWorld();
      camara.updateMatrixWorld();
      v.set(p.x, p.y, 0).project(camara);
      FONDO.uniforms.uCentro.value.set(v.x * .5 + .5, v.y * .5 + .5);
    },
    ilumina(zona: Color, fuerza: number) {
      luces.uZona.value.copy(zona).multiplyScalar(fuerza);
    },
    /** Punto de la pantalla (0..360) a píxeles de la ventana. */
    proyecta(x: number, y: number): [number, number] {
      v.set((x - 180) / 360 * 2.79, (180 - y) / 360 * 2.79, .41).applyMatrix4(reloj.matrixWorld).project(camara);
      return [(v.x * .5 + .5) * ancho, (.5 - v.y * .5) * alto];
    },
    pinta() {
      renderer.render(escena, camara);
    },
    info: renderer.info,
  };
}
export type Reloj = Awaited<ReturnType<typeof creaReloj>>;
