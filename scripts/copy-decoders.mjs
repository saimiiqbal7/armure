// Copies the decoder files the 3D scene needs into public/decoders/, from the installed three.js,
// so they always match the loader version and nothing is fetched from a CDN.
//   basis/  KTX2 (Basis Universal) transcoder, used by KTX2Loader for the model's textures
// Meshopt needs no file: its decoder is embedded in the JS bundle. Draco is not used (useGLTF draco=false).
import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const from = resolve('node_modules/three/examples/jsm/libs/basis')
const to = resolve('public/decoders/basis')
mkdirSync(to, { recursive: true })
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) copyFileSync(resolve(from, f), resolve(to, f))
console.log('decoders copied to public/decoders/basis')
