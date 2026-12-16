// Branding configuration. The official logo lives in /public/branding.
// The logo has dark lettering: on dark backgrounds the Logo component places it on a white plate
// instead of altering the image. No separate compact mark exists, so the compact slot shows the
// full logo at a smaller height (never cropped or stretched).
export const BRANDING = {
  companyName: 'INTERNACIONAL',
  logoAlt: 'Firestop Internacional',
  appTitle: 'Komercijalni CRM',
  codename: 'IB-FIRE',
  version: '0.1.0',
  horizontalLogoSrc: '/branding/firestop-logotip.png' as string | null,
  /** Intrinsic size of the horizontal logo (px) – keeps the aspect ratio and avoids layout shift. */
  horizontalLogoSize: { width: 439, height: 133 },
  compactLogoSrc: null as string | null,
}
