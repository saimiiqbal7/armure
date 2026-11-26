/**
 * Renders the hero's result state (car + film, no motion) to static images:
 *   public/hero/poster.webp          1600×900  (desktop poster under the canvas, no-WebGL fallback)
 *   public/hero/poster-mobile.webp   720×1280  (portrait screens)
 *   public/og-image.jpg              1200×630  (social share, with logo + tagline)
 *
 *   npm run build && npm run preview   (terminal 1)
 *   npm run posters                    (terminal 2; or pass a base URL)
 */
import { chromium, type Page } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const BASE = process.argv[2] ?? 'http://localhost:4173'
mkdirSync(resolve('public/hero'), { recursive: true })

const browser = await chromium
  .launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
  .catch(() => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }))
const page = await browser.newPage({ deviceScaleFactor: 1 })
page.on('pageerror', (e) => console.error('page error:', e.message))
// tsx adds __name() calls to named inner functions; provide it in the page context
await page.addInitScript('globalThis.__name = (f) => f')

async function shot(kind: string, w: number, h: number) {
  await page.setViewportSize({ width: w, height: h })
  await page.goto(`${BASE}/?capture=${kind}`)
  await page.waitForFunction(() => window.__captureReady === true, null, { timeout: 90_000 })
  return page.locator('#capture').screenshot()
}

async function encode(p: Page, png: Buffer, type: string, quality: number) {
  const b64 = await p.evaluate(
    async ({ data, type, quality }) => {
      const img = new Image()
      img.src = `data:image/png;base64,${data}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      c.getContext('2d')!.drawImage(img, 0, 0)
      return c.toDataURL(type, quality).split(',')[1]
    },
    { data: png.toString('base64'), type, quality },
  )
  return Buffer.from(b64, 'base64')
}

writeFileSync(resolve('public/hero/poster.webp'), await encode(page, await shot('desktop', 1600, 900), 'image/webp', 0.82))
console.log('✓ poster.webp')
writeFileSync(resolve('public/hero/poster-mobile.webp'), await encode(page, await shot('mobile', 720, 1280), 'image/webp', 0.82))
console.log('✓ poster-mobile.webp')
writeFileSync(resolve('public/og-image.jpg'), await encode(page, await shot('og', 1200, 630), 'image/jpeg', 0.86))
console.log('✓ og-image.jpg')
await browser.close()
