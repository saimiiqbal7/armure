import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App'

const root = document.getElementById('root')!
const params = new URLSearchParams(location.search)

if (params.has('capture')) {
  // Used by scripts/render-fallback.ts to render stills of the 3D scene.
  import('./hero/CaptureView').then(({ CaptureView }) => {
    root.innerHTML = ''
    createRoot(root).render(<CaptureView />)
  })
} else if (root.hasChildNodes() && root.firstChild?.nodeType === Node.ELEMENT_NODE) {
  hydrateRoot(root, <StrictMode><App /></StrictMode>)
} else {
  createRoot(root).render(<StrictMode><App /></StrictMode>)
}
