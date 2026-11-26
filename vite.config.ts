import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    // three.js is ~600 kB minified and only loads after first paint, so lift the warning threshold.
    chunkSizeWarningLimit: 1200,
  },
  ssr: {
    // Bundle these into the SSR build so pre-rendering runs without ESM/CJS issues.
    noExternal: ['gsap', '@fontsource-variable/inter', '@fontsource-variable/montserrat'],
  },
})
