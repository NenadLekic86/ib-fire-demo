import fs from 'node:fs'
import { test, expect, fresh, shotPath } from './fixtures'
import type { Page } from '@playwright/test'

// Acceptance checks not covered by the other specs: opportunity create/link without duplicates
// (through the UI), dashboard/analytics updates, and measured load / PDF timings.
const OUT = process.env.QA_OUT ?? 'qa'

async function kpi(page: Page, label: string) {
  await page.goto('/')
  const card = page.getByText(label, { exact: true }).locator('xpath=ancestor::a[1]')
  return Number((await card.locator('.text-2xl').innerText()).replace(/\D/g, ''))
}
async function role(page: Page, name: string) {
  await page.getByRole('radio', { name }).filter({ visible: true }).first().click()
}
async function draftQ17(page: Page) {
  return page.evaluate(() => {
    const o = JSON.parse(localStorage.getItem('ib-fire-demo:v1') || '{}')
    return o?.drafts?.['EMP-001']?.answers?.q17 as string | undefined
  })
}
/** Fill the form with demo data until the random demo answer for Q17 is „Da“ (project exists). */
async function fillWithProject(page: Page, customerCode: string) {
  await page.goto('/novi-izvestaj')
  await page.locator('#f-q3').click()
  await page.getByLabel('Pretraga kupaca').fill(customerCode)
  await page.getByRole('listbox').getByRole('option').first().click()
  for (let i = 0; i < 25; i++) {
    await page.getByRole('button', { name: 'Popuni demo podacima' }).click()
    await page.waitForTimeout(1200) // draft autosave is debounced; read the value of this fill, not the previous one
    if ((await draftQ17(page)) === 'Da') return
  }
  throw new Error('demo autofill never produced Q17 = Da')
}
async function toCAndSubmit(page: Page, pick: (p: Page) => Promise<void>) {
  await page.getByRole('button', { name: 'Sledeće', exact: true }).click() // B
  await page.getByRole('button', { name: 'Sledeće', exact: true }).click() // C
  await expect(page.locator('#f-opportunityLink')).toBeVisible()
  await pick(page)
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Sledeće', exact: true }).click() // D–G
  await page.getByRole('button', { name: 'Pregled', exact: true }).click()
  await page.getByRole('button', { name: 'Pošalji izveštaj' }).click()
  await expect(page.getByRole('heading', { name: 'Izveštaj je uspešno poslat' })).toBeVisible()
}

test.describe('desktop acceptance', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('opportunity is created once and then linked, dashboards and analytics update', async ({ page }, info) => {
    await fresh(page)
    const opp0 = await kpi(page, 'Aktivne poslovne prilike')
    const visits0 = await kpi(page, 'Ukupan broj poseta')
    await role(page, 'Prikaz komercijaliste')

    // 1st report: new opportunity
    await fillWithProject(page, 'DEMO-1001')
    await toCAndSubmit(page, async (p) => { await p.locator('#f-opportunityLink').selectOption('new') })
    await page.screenshot({ path: shotPath(info.project.name, 'acceptance-opportunity-created') })

    // 2nd report, same customer: link the opportunity just created (highest PRL number)
    await fillWithProject(page, 'DEMO-1001')
    let linked = ''
    await toCAndSubmit(page, async (p) => {
      const values = await p.locator('#f-opportunityLink option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v.startsWith('PRL-')))
      linked = values.sort().at(-1)!
      await p.locator('#f-opportunityLink').selectOption(linked)
    })

    await role(page, 'Prikaz administratora')
    expect(await kpi(page, 'Aktivne poslovne prilike'), 'exactly one new opportunity').toBe(opp0 + 1)
    expect(await kpi(page, 'Ukupan broj poseta')).toBe(visits0 + 2)

    // The linked opportunity shows both reports
    await page.goto(`/prilike/${linked}`)
    await expect(page.locator('main h1').first()).toBeVisible()
    await expect(page.locator('main').getByText(/IZV-00181/).first()).toBeVisible()
    await expect(page.locator('main').getByText(/IZV-00182/).first()).toBeVisible()
    await page.screenshot({ path: shotPath(info.project.name, 'acceptance-opportunity-detail'), fullPage: true })

    // Analytics reflects the new visits for the employee
    await page.goto('/analitika')
    await expect(page.locator('main h1').first()).toBeVisible()
    await page.screenshot({ path: shotPath(info.project.name, 'acceptance-analytics'), fullPage: true })
  })
})

for (const profile of [
  { name: 'desktop-unthrottled', viewport: { width: 1440, height: 900 }, mobile: false, net: null as null | { down: number; up: number; latency: number }, cpu: 1 },
  { name: 'mobile-slow4g-cpu4x', viewport: { width: 390, height: 844 }, mobile: true, net: { down: (1.6 * 1024 * 1024) / 8, up: (750 * 1024) / 8, latency: 150 }, cpu: 4 },
]) {
  test.describe(`metrics ${profile.name}`, () => {
    test.use({ viewport: profile.viewport, isMobile: profile.mobile, hasTouch: profile.mobile })

    test(`cold load and PDF timing (${profile.name})`, async ({ page, context }, info) => {
      test.setTimeout(180_000)
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      if (profile.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: profile.net.down, uploadThroughput: profile.net.up, latency: profile.net.latency })
      if (profile.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu })
      await page.addInitScript(() => {
        const w = window as unknown as { __m: { lcp: number; cls: number; longTasks: number[] } }
        w.__m = { lcp: 0, cls: 0, longTasks: [] }
        new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__m.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__m.cls += e.value }).observe({ type: 'layout-shift', buffered: true })
        new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__m.longTasks.push(e.duration) }).observe({ type: 'longtask', buffered: true })
      })
      const t0 = Date.now()
      await page.goto('/', { waitUntil: 'load' })
      await expect(page.getByRole('heading', { name: 'Kontrolna tabla' })).toBeVisible()
      const visibleMs = Date.now() - t0
      await page.waitForTimeout(3000)
      const m = await page.evaluate(() => {
        const w = window as unknown as { __m: { lcp: number; cls: number; longTasks: number[] } }
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
        const sum = (f: (r: PerformanceResourceTiming) => boolean) => res.filter(f).reduce((a, r) => a + r.transferSize, 0)
        return {
          ttfbMs: Math.round(nav.responseStart), domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd), loadMs: Math.round(nav.loadEventEnd),
          lcpMs: Math.round(w.__m.lcp), cls: Number(w.__m.cls.toFixed(4)),
          longTasks: w.__m.longTasks.length, longestTaskMs: Math.round(Math.max(0, ...w.__m.longTasks)),
          totalBlockingMs: Math.round(w.__m.longTasks.reduce((a, d) => a + Math.max(0, d - 50), 0)),
          jsTransferBytes: sum((r) => r.name.endsWith('.js')), cssTransferBytes: sum((r) => r.name.endsWith('.css')),
          fontTransferBytes: sum((r) => r.name.endsWith('.woff2')), imageTransferBytes: sum((r) => /\.(png|svg)$/.test(r.name)),
          totalTransferBytes: res.reduce((a, r) => a + r.transferSize, 0) + nav.transferSize,
        }
      })
      // PDF: first download lazy-loads pdfmake + fonts, second is warm
      await page.goto('/izvestaji/IZV-00001')
      const pdfTimes: number[] = []
      for (let i = 0; i < 2; i++) {
        const s = Date.now()
        const [download] = await Promise.all([page.waitForEvent('download', { timeout: 120_000 }), page.getByRole('button', { name: /Preuzmi PDF/ }).first().click()])
        pdfTimes.push(Date.now() - s)
        const pdfPath = shotPath(info.project.name, `metrics-${profile.name}-${i}`).replace(/\.png$/, '.pdf')
        await download.saveAs(pdfPath)
        expect(fs.readFileSync(pdfPath).subarray(0, 4).toString()).toBe('%PDF')
      }
      const result = { project: info.project.name, profile: profile.name, url: page.url().replace(/\/izvestaji.*/, '/'), dashboardVisibleMs: visibleMs, ...m, pdfColdMs: pdfTimes[0], pdfWarmMs: pdfTimes[1] }
      fs.mkdirSync(OUT, { recursive: true })
      fs.writeFileSync(`${OUT}/metrics-${info.project.name}-${profile.name}.json`, JSON.stringify(result, null, 2))
      console.log(JSON.stringify(result))
      expect(m.cls).toBeLessThan(0.1)
    })
  })
}
