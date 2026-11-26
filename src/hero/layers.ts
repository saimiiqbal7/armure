/**
 * PPF build-up shown in the "Engineered in layers" chapter, top → bottom.
 * Thicknesses are exaggerated for readability, not to scale.
 */
export type Layer = { id: string; label: string; kind: 'film' | 'paint'; thickness: number }

export const LAYERS: Layer[] = [
  { id: 'top', label: 'Self-healing top coat', kind: 'film', thickness: 0.022 },
  { id: 'tpu', label: 'TPU film core', kind: 'film', thickness: 0.055 },
  { id: 'adhesive', label: 'Adhesive', kind: 'film', thickness: 0.02 },
  { id: 'clear', label: 'Clear coat', kind: 'paint', thickness: 0.028 },
  { id: 'base', label: 'Base paint', kind: 'paint', thickness: 0.03 },
  { id: 'primer', label: 'Primer', kind: 'paint', thickness: 0.026 },
  { id: 'metal', label: 'Metal', kind: 'paint', thickness: 0.07 },
]
