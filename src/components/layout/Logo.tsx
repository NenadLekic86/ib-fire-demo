import { BRANDING } from '@/lib/branding'
import { cn } from '@/lib/utils'

/**
 * Logo slot. Shows the official logo when BRANDING.*LogoSrc is configured, otherwise a
 * neutral text placeholder. It is deliberately NOT a designed logo.
 */
export function Logo({ variant = 'horizontal', className, tone = 'dark' }: { variant?: 'horizontal' | 'compact'; className?: string; tone?: 'dark' | 'light' }) {
  const src = variant === 'horizontal' ? BRANDING.horizontalLogoSrc : BRANDING.compactLogoSrc
  if (src) return <img src={src} alt={BRANDING.companyName} className={cn(variant === 'horizontal' ? 'h-9 w-auto' : 'size-9', className)} />
  const onDark = tone === 'dark'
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
