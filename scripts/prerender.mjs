// Injects server-rendered HTML into dist/index.html so all text is in the static page,
// and inlines the (small) stylesheet to remove a render-blocking request.
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const { render } = await import(resolve('dist-ssr/entry-server.js'))
let html = readFileSync(resolve(dist, 'index.html'), 'utf8')
html = html.replace('<!--app-html-->', render())
html = html.replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/, (_, href) => {
  const css = readFileSync(resolve(dist, href.slice(1)), 'utf8')
  return `<style>${css}</style>`
})
writeFileSync(resolve(dist, 'index.html'), html)
rmSync(resolve('dist-ssr'), { recursive: true, force: true })
console.log('prerendered dist/index.html')
