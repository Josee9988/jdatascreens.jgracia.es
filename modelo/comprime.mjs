// Comprime el GLB que saca exporta.py (Meshopt y gzip). Uso: node modelo/comprime.mjs entrada.glb public/modelo/reloj.bin
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup, meshopt, prune, weld} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';

const [, , entrada, salida] = process.argv;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const doc = await io.read(entrada);
await doc.transform(dedup(), weld(), prune({keepAttributes: true}),
  meshopt({encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14}));
fs.writeFileSync(salida, gzipSync(await io.writeBinary(doc), {level: 9}));
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' kB';
console.log(`${kb(entrada)} -> ${kb(salida)}`);
