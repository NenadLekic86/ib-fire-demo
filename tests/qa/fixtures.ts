import { test as base, expect, type Page } from '@playwright/test'
import fs from 'node:fs'

export const SHOTS = process.env.QA_SHOTS ?? 'qa/screenshots'
const ORIGIN = new URL(process.env.BASE_URL ?? 'http://localhost:4173').origin

export type Viewport = { w: number; h: number; kind: 'mobile-portrait' | 'mobile-landscape' | 'tablet-portrait' | 'tablet-landscape' | 'desktop' }

const ALL_VIEWPORTS: Viewport[] = [
  { w: 320, h: 568, kind: 'mobile-portrait' }, { w: 360, h: 800, kind: 'mobile-portrait' }, { w: 375, h: 812, kind: 'mobile-portrait' },
  { w: 390, h: 844, kind: 'mobile-portrait' }, { w: 393, h: 852, kind: 'mobile-portrait' }, { w: 414, h: 896, kind: 'mobile-portrait' },
  { w: 430, h: 932, kind: 'mobile-portrait' },
  { w: 844, h: 390, kind: 'mobile-landscape' }, { w: 932, h: 430, kind: 'mobile-landscape' },
  { w: 768, h: 1024, kind: 'tablet-portrait' }, { w: 800, h: 1280, kind: 'tablet-portrait' }, { w: 820, h: 1180, kind: 'tablet-portrait' },
  { w: 834, h: 1194, kind: 'tablet-portrait' },
  { w: 1024, h: 768, kind: 'tablet-landscape' }, { w: 1180, h: 820, kind: 'tablet-landscape' }, { w: 1280, h: 800, kind: 'tablet-landscape' },
  { w: 1194, h: 834, kind: 'tablet-landscape' },
  { w: 1366, h: 768, kind: 'desktop' }, { w: 1440, h: 900, kind: 'desktop' }, { w: 1920, h: 1080, kind: 'desktop' },
]

/** QA_VIEWPORTS="360x800,390x844" limits the matrix to a subset. */
export const VIEWPORTS = process.env.QA_VIEWPORTS
  ? ALL_VIEWPORTS.filter((v) => process.env.QA_VIEWPORTS!.split(',').includes(`${v.w}x${v.h}`))
  : ALL_VIEWPORTS

export const isTouch = (v: Viewport) => v.kind !== 'desktop'

/**
 * Every QA test fails on: uncaught page errors, console errors, and any request that leaves the
 * local preview origin (the demo must not contact external services).
 */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
      page.on('console', (m) => { if (m.type() === 'error') problems.push(`console.error: ${m.text()}`) })
      page.on('request', (r) => {
        const url = r.url()
        if (!(url.startsWith(`${ORIGIN}/`) || /^(data:|blob:|about:)/.test(url))) problems.push(`external request: ${url}`)
      })
      await use()
      expect(problems, 'no console errors, page errors or external requests').toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export function shotPath(project: string, name: string) {
  const dir = `${SHOTS}/${project}`
  fs.mkdirSync(dir, { recursive: true })
  return `${dir}/${name}.png`
}

export async function fresh(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await expect(page.getByText('DEMO VERZIJA – demonstracioni podaci').filter({ visible: true }).first()).toBeVisible()
}

/** Page-level horizontal scroll and elements sticking out of the viewport (outside scroll containers). */
export async function layoutProblems(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement
    const vw = doc.clientWidth
    const issues: string[] = []
    const pageOverflow = doc.scrollWidth - vw
    if (pageOverflow > 1) issues.push(`page scrolls horizontally by ${pageOverflow}px`)
    const clippedByAncestor = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true
      }
      return false
    }
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) return
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.position === 'fixed') return
      if (r.right > vw + 1 || r.left < -1) {
        if (!clippedByAncestor(el)) issues.push(`${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).slice(0, 60)} spans ${Math.round(r.left)}..${Math.round(r.right)} (vw ${vw})`)
      }
    })
    return issues.slice(0, 10)
  })
}

/** Interactive controls in <main> smaller than the WCAG 2.2 minimum target size (24×24 CSS px). */
export async function smallTargets(page: Page, min = 24) {
  return page.evaluate((minSize) => {
    const out: string[] = []
    const sel = 'main button, main a[href], main select, main textarea, main input:not([type=radio]):not([type=checkbox]):not([type=hidden]), main label:has(input[type=radio]), main label:has(input[type=checkbox])'
    document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) return
      if (el.closest('.sr-only, table, [data-inline-link]')) return
      // inline text links inside paragraphs are exempt (WCAG 2.5.8 "inline" exception)
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return
      if (r.height < minSize || r.width < minSize) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || (el as HTMLInputElement).name || '').trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`)
    })
    return out
  }, min)
}

/** The official logo is present, loaded and not distorted. */
export async function expectLogo(page: Page) {
  const logo = page.locator('img[alt="Firestop Internacional"]').filter({ visible: true }).first()
  await expect(logo).toBeVisible()
  const info = await logo.evaluate((img: HTMLImageElement) => {
    const r = img.getBoundingClientRect()
    return { natural: img.naturalWidth, ratio: r.width / r.height, src: img.currentSrc }
  })
  expect(info.natural, 'logo loaded').toBe(439)
  expect(Math.abs(info.ratio - 439 / 133), 'logo aspect ratio preserved').toBeLessThan(0.05)
  return info
}
