type Props = {
  /** Leave empty to render a labelled placeholder. */
  src?: string
  alt: string
  /** Shown on the placeholder so it's clear what goes here. */
  label: string
  className?: string
  imgClassName?: string
  sizes?: string
}

/** Image with a visible placeholder state for assets the client will supply. */
export function ImageSlot({ src, alt, label, className = '', imgClassName = '', sizes }: Props) {
  if (src)
    return (
      <div className={`overflow-hidden ${className}`}>
        <img src={src} alt={alt} loading="lazy" decoding="async" sizes={sizes} className={`h-full w-full object-cover ${imgClassName}`} />
      </div>
    )
  return (
    <div className={`slot ${className}`} role="img" aria-label={alt || label}>
      <span className="slot__label" aria-hidden="true">
        {label}
      </span>
    </div>
  )
}
