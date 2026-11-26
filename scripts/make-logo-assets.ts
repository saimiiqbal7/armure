/**
 * Builds web-sized logo assets from the master logo file.
 *
 *   npm run logo            (reads public/ArmureLogo.webp by default)
 *   npm run logo -- path/to/new-logo.png
 *
 * Writes:
 *   public/brand/logo.webp          trimmed lockup, 400px wide (header/footer, shown ≤200px)
 *   public/brand/logo-mark.png      helmet only, 512px square
 *   public/favicon-32.png, apple-touch-icon.png (180px, navy background)
 *
 * The master must have a transparent background. The helmet crop assumes the
 * wordmark sits below the helmet (as in the current lockup); adjust HELMET_MAX_Y if not.
 */
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'

const SRC = resolve(process.argv[2] ?? 'public/ArmureLogo.webp')
/** Fraction of the trimmed height where the helmet ends and the wordmark begins. */
const HELMET_MAX_Y = 0.64

const mime = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }[
  extname(SRC).toLowerCase()
]
if (!mime) throw new Error(`Unsupported logo format: ${SRC}`)

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
const page = await browser.newPage()
// tsx adds __name() calls to named inner functions; provide it in the page context
await page.evaluate('globalThis.__name = (f) => f')
const out = await page.evaluate(
  async ({ src, helmetMaxY }) => {
    const img = new Image()
    img.src = src
    await img.decode()
    const full = document.createElement('canvas')
    full.width = img.naturalWidth
    full.height = img.naturalHeight
    const fctx = full.getContext('2d')!
    fctx.drawImage(img, 0, 0)
    const data = fctx.getImageData(0, 0, full.width, full.height).data
    const bbox = (y0: number, y1: number) => {
      let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1
      for (let y = y0; y < y1; y++)
        for (let x = 0; x < full.width; x++)
          if (data[(y * full.width + x) * 4 + 3] > 8) {
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
          }
      return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
    }
    const all = bbox(0, full.height)
    const helmet = bbox(all.y, all.y + Math.round(all.h * helmetMaxY))

    const render = (r: { x: number; y: number; w: number; h: number }, w: number, h: number, pad: number, bg?: string, type = 'image/png', q?: number) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')!
      if (bg) {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, w, h)
      }
      const s = Math.min((w - 2 * pad) / r.w, (h - 2 * pad) / r.h)
      const dw = r.w * s
      const dh = r.h * s
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(full, r.x, r.y, r.w, r.h, (w - dw) / 2, (h - dh) / 2, dw, dh)
      return c.toDataURL(type, q).split(',')[1]
    }
    const lockW = 400
    const lockH = Math.round((all.h / all.w) * lockW)
    return {
      ratio: all.w / all.h,
      lockup: render(all, lockW, lockH, 0, undefined, 'image/webp', 0.9),
      mark: render(helmet, 512, 512, 8),
      fav32: render(helmet, 32, 32, 0),
      apple: render(helmet, 180, 180, 18, '#0b1430'),
    }
  },
  { src: `data:${mime};base64,${readFileSync(SRC).toString('base64')}`, helmetMaxY: HELMET_MAX_Y },
)
await browser.close()

mkdirSync('public/brand', { recursive: true })
const w = (p: string, b64: string) => writeFileSync(p, Buffer.from(b64, 'base64'))
w('public/brand/logo.webp', out.lockup)
w('public/brand/logo-mark.png', out.mark)
w('public/favicon-32.png', out.fav32)
w('public/apple-touch-icon.png', out.apple)
console.log(`✓ logo assets written (lockup aspect ratio ${out.ratio.toFixed(3)}; update LOGO_RATIO in src/components/Logo.tsx if it changed)`)
