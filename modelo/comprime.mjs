// Comprime el GLB que saca exporta.py (Meshopt). Uso: node modelo/comprime.mjs entrada.glb salida.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup, meshopt, prune, weld} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import fs from 'node:fs';

const [, , entrada, salida] = process.argv;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const doc = await io.read(entrada);
await doc.transform(dedup(), weld(), prune({keepAttributes: true}),
  meshopt({encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14}));
await io.write(salida, doc);
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' kB';
console.log(`${kb(entrada)} -> ${kb(salida)}`);
