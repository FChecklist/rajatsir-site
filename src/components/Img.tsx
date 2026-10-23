import { IMG } from '../content/images.gen'

interface Props {
  name: keyof typeof IMG | string
  alt: string
  /** Above-the-fold image: eager, high priority. Everything else is lazy. */
  priority?: boolean
  sizes?: string
  className?: string
}

/** AVIF, then WebP, with explicit width/height so nothing shifts while loading. */
export function Img({ name, alt, priority = false, sizes = '100vw', className }: Props) {
  const m = (IMG as Record<string, { w: number; h: number; widths: readonly number[] }>)[name]
  if (!m) throw new Error(`Unknown image: ${name}`)
  const srcset = (ext: string) => m.widths.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ')
  const biggest = m.widths[m.widths.length - 1]!
  return (
    <picture>
      <source type="image/avif" srcSet={srcset('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcset('webp')} sizes={sizes} />
      <img
        src={`/img/${name}-${biggest}.webp`}
        width={m.w}
        height={m.h}
        alt={alt}
        className={className}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        {...(priority ? { fetchPriority: 'high' as const } : {})}
      />
    </picture>
  )
}
