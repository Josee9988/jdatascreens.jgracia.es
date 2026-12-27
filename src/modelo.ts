// Lee reloj.bin: el GLB que saca modelo/comprime.mjs, comprimido con gzip porque GitHub Pages no comprime los .glb.
// Solo cubre lo que lleva ese archivo (Meshopt y atributos cuantizados), así no hace falta el cargador completo de Three.js.
import {BufferAttribute, BufferGeometry, Group, InterleavedBuffer, InterleavedBufferAttribute, Mesh, type Material} from 'three';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const NUMEROS = {5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array};
const TAMANO = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4};
const NOMBRES: Record<string, string> = {POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'color'};

interface Meshopt {byteOffset?: number; byteLength: number; byteStride: number; count: number; mode: string; filter?: string}
interface GLTF {
  nodes: {name: string; mesh?: number; translation?: [number, number, number]; scale?: [number, number, number]}[];
  meshes: {primitives: {attributes: Record<string, number>; indices: number}[]}[];
  accessors: {bufferView: number; byteOffset?: number; componentType: keyof typeof NUMEROS; count: number; normalized?: boolean; type: keyof typeof TAMANO}[];
  bufferViews: {byteStride?: number; extensions: {EXT_meshopt_compression: Meshopt}}[];
}

export async function leeModelo(respuesta: Response, materiales: Record<string, Material>) {
  if (!respuesta.ok) throw new Error(`Modelo: ${respuesta.status}`);
  let datos = await respuesta.arrayBuffer();
  if (new Uint8Array(datos)[0] === 0x1f) // algún servidor podría entregarlo ya descomprimido
    datos = await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await MeshoptDecoder.ready;

  const largo = new DataView(datos).getUint32(12, true);
  const gltf: GLTF = JSON.parse(new TextDecoder().decode(new Uint8Array(datos, 20, largo)));
  const vistas = gltf.bufferViews.map(({extensions: {EXT_meshopt_compression: m}}) => {
    const salida = new Uint8Array(m.count * m.byteStride);
    MeshoptDecoder.decodeGltfBuffer(salida, m.count, m.byteStride, new Uint8Array(datos, 28 + largo + (m.byteOffset ?? 0), m.byteLength), m.mode, m.filter);
    return salida.buffer;
  });
  const atributo = (i: number) => {
    const {bufferView, byteOffset = 0, componentType, count, normalized, type} = gltf.accessors[i];
    const Tipo = NUMEROS[componentType], n = TAMANO[type], paso = gltf.bufferViews[bufferView].byteStride, bytes = Tipo.BYTES_PER_ELEMENT;
    if (!paso || paso === n * bytes) return new BufferAttribute(new Tipo(vistas[bufferView], byteOffset, count * n), n, normalized);
    return new InterleavedBufferAttribute(new InterleavedBuffer(new Tipo(vistas[bufferView]), paso / bytes), n, byteOffset / bytes, normalized);
  };

  const grupo = new Group();
  for (const nodo of gltf.nodes) {
    if (nodo.mesh === undefined) continue;
    for (const {attributes, indices} of gltf.meshes[nodo.mesh].primitives) {
      const g = new BufferGeometry();
      for (const [nombre, i] of Object.entries(attributes)) g.setAttribute(NOMBRES[nombre], atributo(i));
      g.setIndex(atributo(indices) as BufferAttribute);
      const pieza = new Mesh(g, materiales[nodo.name]);
      if (nodo.translation) pieza.position.set(...nodo.translation);
      if (nodo.scale) pieza.scale.set(...nodo.scale);
      grupo.add(pieza);
    }
  }
  return grupo;
}
