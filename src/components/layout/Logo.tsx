import { BRANDING } from '@/lib/branding'
import { cn } from '@/lib/utils'

/**
 * Official logo slot. `tone="dark"` = the logo sits on a dark surface (sidebar): the image is shown
 * on a white plate so the dark lettering stays readable. The image is never cropped or distorted
 * (height-driven sizing, `w-auto`, `object-contain`). Falls back to a neutral text placeholder when
 * no logo is configured.
 */
export function Logo({ variant = 'horizontal', className, tone = 'dark' }: { variant?: 'horizontal' | 'compact'; className?: string; tone?: 'dark' | 'light' }) {
  const onDark = tone === 'dark'
  const src = variant === 'compact' ? (BRANDING.compactLogoSrc ?? BRANDING.horizontalLogoSrc) : BRANDING.horizontalLogoSrc
  if (src) {
    const usesHorizontal = src === BRANDING.horizontalLogoSrc
    const img = (
      <img
        src={src}
        alt={BRANDING.logoAlt}
        width={usesHorizontal ? BRANDING.horizontalLogoSize.width : undefined}
        height={usesHorizontal ? BRANDING.horizontalLogoSize.height : undefined}
        draggable={false}
        className={cn('block w-auto max-w-none object-contain', variant === 'horizontal' ? 'h-10' : 'h-7', !onDark && className)}
      />
    )
    if (!onDark) return img
    return <span className={cn('inline-flex items-center rounded-md bg-white px-3 py-1.5 shadow-sm ring-1 ring-black/5', className)}>{img}</span>
  }
  if (variant === 'compact') {
    return (
      <span
        aria-label={`${BRANDING.companyName} – mesto za logo`}
        className={cn('inline-flex size-9 items-center justify-center rounded border border-dashed text-[11px] font-bold tracking-wider', onDark ? 'border-white/40 text-white' : 'border-slate-400 text-slate-700', className)}
      >
        IN
      </span>
    )
  }
  return (
    <span
      aria-label={`${BRANDING.companyName} – mesto za logo`}
      className={cn('inline-flex h-9 items-center rounded border border-dashed px-2.5 text-sm font-bold tracking-[0.18em]', onDark ? 'border-white/35 text-white' : 'border-slate-400 text-slate-800', className)}
    >
      {BRANDING.companyName}
    </span>
  )
}
