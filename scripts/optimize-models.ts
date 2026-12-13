/**
 * npm run optimize:models
 *
 * Regenerates the deployed models from the originals in models-src/ (which never ship):
 *   models-src/<name>.glb  →  public/<OUT[name] ?? name>.glb
 *
 * Same steps as `gltf-transform optimize` (dedup, instance, flatten, join, weld, resample, prune, sparse),
 * with palette merging and simplification off (palette renames materials and breaks paint detection), then:
 *   - textures resized to at most 2048 px
 *   - KTX2 textures: UASTC for normal / occlusion / metal-roughness maps, ETC1S for colour maps
 *   - meshopt geometry compression
 * KTX2 is encoded with the Basis Universal WASM build (ktx2-encoder), so no system install (toktx) is needed.
 * The decoders the site needs are self-hosted in public/decoders/ (see scripts/copy-decoders.ts).
 */
import { readdirSync, statSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, flatten, instance, join, meshopt, prune, resample, sparse, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { ktx2 } from 'ktx2-encoder/gltf-transform'
import sharp from 'sharp'

const SRC = resolve('models-src')
const DEST = resolve('public')
/** Output name per source file (default: same name). */
const OUT: Record<string, string> = { 'mercedes-300sl-source': 'car' }
const MAX_TEXTURE = 2048

const imageDecoder = async (buffer: Uint8Array) => {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data: new Uint8Array(data), width: info.width, height: info.height }
}

const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`

await MeshoptEncoder.ready
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})

const files = readdirSync(SRC).filter((f) => f.endsWith('.glb'))
if (!files.length) console.warn(`No .glb files in ${SRC}`)

for (const file of files) {
  const name = basename(file, '.glb')
  const src = resolve(SRC, file)
  const out = resolve(DEST, `${OUT[name] ?? name}.glb`)
  const doc = await io.read(src)

  await doc.transform(
    dedup(),
    instance(),
    flatten(),
    join(),
    weld(),
    resample(),
    prune(),
    sparse(),
    // resize only (keeps the source format; KTX2 encoding follows)
    textureCompress({ encoder: sharp, resize: [MAX_TEXTURE, MAX_TEXTURE] }),
    // data textures: UASTC (higher quality, linear)
    ktx2({
      slots: /^(normalTexture|occlusionTexture|metallicRoughnessTexture)$/,
      isUASTC: true,
      isPerceptual: false,
      isSetKTX2SRGBTransferFunc: false,
      isNormalMap: true,
      enableRDO: true,
      rdoQualityLevel: 4,
      needSupercompression: true,
      generateMipmap: true,
      imageDecoder,
    }),
    // colour textures: ETC1S (smallest, sRGB)
    ktx2({
      slots: /^(baseColorTexture|emissiveTexture|.*Color.*Texture)$/,
      isUASTC: false,
      isPerceptual: true,
      isSetKTX2SRGBTransferFunc: true,
      qualityLevel: 255,
      compressionLevel: 2,
      generateMipmap: true,
      imageDecoder,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  )

  const left = doc.getRoot().listTextures().filter((t) => t.getMimeType() !== 'image/ktx2')
  if (left.length) console.warn(`  ${left.length} texture(s) not converted to KTX2: ${left.map((t) => t.getMimeType()).join(', ')}`)

  await io.write(out, doc)
  console.log(`${file}: ${kb(statSync(src).size)} → ${basename(out)} ${kb(statSync(out).size)}`)
}
