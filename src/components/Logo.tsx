/** Width / height of public/brand/logo.webp (printed by `npm run logo`). */
const LOGO_RATIO = 1.513

type Props = { height: number; className?: string; eager?: boolean }

/** Armure lockup: knight-helmet mascot + wordmark. Generated from public/ArmureLogo.webp by `npm run logo`. */
export function Logo({ height, className, eager }: Props) {
  return (
    <img
      src="/brand/logo.webp"
      alt="Armure"
      width={Math.round(height * LOGO_RATIO)}
      height={height}
      className={className}
      style={{ height, width: 'auto' }}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}
