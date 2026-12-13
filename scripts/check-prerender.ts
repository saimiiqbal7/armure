/**
 * npm run build && npm run test:seo
 * Checks the pre-rendered dist/index.html contains, as text, every product's name, tagline, points and spec
 * values, and every installer's name, city, address and phone. Exits non-zero if anything is missing.
 */
import { readFileSync } from 'node:fs'
import { films, thicknessText, warrantyText } from '../src/data/films'
import { installers, cityById } from '../src/data/installers'

const html = readFileSync('dist/index.html', 'utf8')
const body = html.slice(html.indexOf('<div id="root">'))
const text = body
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&#x27;|&#39;/g, "'")
  .replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ')

const missing: string[] = []
let checked = 0
const need = (label: string, s: string) => {
  checked++
  if (!text.includes(s)) missing.push(`${label}: ${JSON.stringify(s)}`)
}

for (const f of films) {
  need(`${f.id} name`, f.name)
  need(`${f.id} tagline`, f.tagline)
  f.points.forEach((p) => need(`${f.id} point`, p))
  need(`${f.id} VLT`, `${f.vlt}%`)
  need(`${f.id} warranty`, warrantyText(f))
  if (f.category === 'ppf') {
    const l = f.layers
    need(`${f.id} thickness`, thicknessText(f))
    need(`${f.id} layers`, `Topcoat ${l.topcoat} µm · TPU ${l.tpu} µm (±${l.tpuTolerance}) · Adhesive ${l.adhesive} µm · Liner ${l.liner} µm`)
    need(`${f.id} material`, f.material)
    need(`${f.id} coverage`, f.warrantyCoverage.join(', '))
  } else {
    for (const v of [`${f.irRejection}%`, `${f.tser}%`, `${f.uvBlock}%`, f.structure, f.layers.join(' · ')]) need(`${f.id} spec`, v)
  }
}
for (const i of installers) {
  need(`${i.id} name`, i.name)
  need(`${i.id} city`, cityById(i.city).name)
  need(`${i.id} address`, i.address)
  i.phones.forEach((p) => need(`${i.id} phone`, p))
}

if (missing.length) {
  console.error(`✗ ${missing.length} of ${checked} strings missing from dist/index.html:\n  ${missing.join('\n  ')}`)
  process.exit(1)
}
console.log(`✓ dist/index.html contains all ${checked} product and installer strings`)
