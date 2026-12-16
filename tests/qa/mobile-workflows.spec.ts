import fs from 'node:fs'
import { test, expect, fresh, layoutProblems, shotPath } from './fixtures'
import type { Page } from '@playwright/test'

// Critical field-employee workflows on a phone and a tablet (touch + mobile emulation, Chromium).
const DEVICES = [
  { name: 'phone-390x844', viewport: { width: 390, height: 844 } },
  { name: 'tablet-820x1180', viewport: { width: 820, height: 1180 } },
]

const next = (page: Page) => page.getByRole('button', { name: 'Sledeće', exact: true }).click()
const prev = (page: Page) => page.getByRole('button', { name: 'Prethodno', exact: true }).click()
async function noLayoutProblems(page: Page, where: string) {
  await page.waitForTimeout(150)
  expect(await layoutProblems(page), where).toEqual([])
}
async function asEmployee(page: Page) {
  await page.getByRole('radio', { name: 'Prikaz komercijaliste' }).filter({ visible: true }).first().click()
}
async function reportCount(page: Page) {
  await page.goto('/izvestaji')
  const t = await page.getByText(/od \d+/).first().innerText()
  return Number(t.match(/od (\d+)/)![1])
}

for (const d of DEVICES) {
  test.describe(d.name, () => {
    test.use({ viewport: d.viewport, hasTouch: true, isMobile: true })

    test('navigation drawer, customer search and new customer request', async ({ page }, info) => {
      await fresh(page)
      await asEmployee(page)
      if (d.viewport.width < 1024) {
        await page.getByRole('button', { name: 'Otvori meni' }).click()
        await page.getByRole('dialog').getByRole('link', { name: 'Obaveze' }).click()
        await expect(page).toHaveURL(/\/obaveze/)
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await page.getByRole('button', { name: 'Otvori meni' }).click()
        await page.keyboard.press('Escape')
        await expect(page.getByRole('dialog')).toHaveCount(0)
      }
      await page.goto('/novi-izvestaj')
      const search = async (q: string, expectText: RegExp) => {
        await page.locator('#f-q3').click()
        await page.getByLabel('Pretraga kupaca').fill(q)
        await expect(page.getByRole('option').filter({ hasText: expectText }).first()).toBeVisible()
      }
      await search('Steel', /Demo Steel Systems/) // name
      await page.keyboard.press('Escape')
      await search('demo-1001', /DEMO-1001/) // code, case-insensitive
      await page.keyboard.press('Escape')
      await search('nis', /Niš/) // city, diacritics-insensitive
      await page.screenshot({ path: shotPath(info.project.name, `${d.name}-customer-search-city`) })
      await page.getByLabel('Pretraga kupaca').fill('DEMO-1001')
      await page.getByRole('option', { name: /Demo Steel Systems/ }).click()
      await expect(page.locator('#f-q5')).toHaveValue('Čeličara / proizvođač čeličnih konstrukcija')
      await expect(page.locator('#f-q4')).not.toHaveValue('')

      // New customer request from inside the report
      await page.locator('#f-q3').click()
      await page.getByRole('button', { name: /Novi kupac/ }).click()
      await page.getByLabel('Naziv firme *').fill('Demo Mobilna Gradnja d.o.o.')
      await page.getByLabel('Grad *').fill('Kragujevac')
      await page.getByLabel('Tip kupca *').selectOption('Građevinska firma / izvođač')
      await page.getByLabel('Sagovornik – ime i prezime *').fill('Ana Probić')
      await page.getByLabel('Funkcija sagovornika *').selectOption('Nabavka')
      await noLayoutProblems(page, 'new customer dialog')
      await page.getByRole('button', { name: 'Pošalji zahtev' }).click()
      await expect(page.locator('#f-q3')).toContainText('Demo Mobilna Gradnja d.o.o.')
      await expect(page.locator('#f-q5')).toHaveValue('Građevinska firma / izvođač')
    })

    test('complete report: validation, conditions, long text, draft, orientation, submit, PDF, follow-up', async ({ page }, info) => {
      await fresh(page)
      await asEmployee(page)
      const before = await reportCount(page)
      await page.goto('/novi-izvestaj')

      // Required-field validation blocks the step
      await next(page)
      await expect(page.getByText('Izaberite jednu opciju.').first()).toBeVisible()
      await expect(page.getByText('A. PODACI O POSETI')).toBeVisible()
      await page.screenshot({ path: shotPath(info.project.name, `${d.name}-validation`) })

      await page.locator('#f-q3').click()
      await page.getByLabel('Pretraga kupaca').fill('DEMO-1001')
      await page.getByRole('option', { name: /Demo Steel Systems/ }).click()
      await page.getByRole('button', { name: 'Popuni demo podacima' }).click()

      // Long text with an unbreakable token must not break the layout
      await next(page) // B
      const long = 'Dugačak opis potreba kupca '.repeat(40) + 'https://example.com/' + 'x'.repeat(140)
      await page.locator('#f-q11').fill(long)
      await noLayoutProblems(page, 'long text in B')

      // Section D follows the customer type (D1 / D2 / D3 / none)
      await next(page) // C
      await page.getByRole('radio', { name: 'Da', exact: true }).click()
      await expect(page.getByText('Naziv projekta, investitor i lokacija')).toBeVisible()
      // Numeric estimate fields: only digits and separators are accepted
      await page.locator('#f-q21_qty').fill('1.500,5kg')
      await expect(page.locator('#f-q21_qty')).toHaveValue('1.500,5')
      await page.getByRole('radio', { name: 'Još nije utvrđeno', exact: true }).click()
      await page.getByRole('radio', { name: 'Ne', exact: true }).click()
      await expect(page.getByText('Naziv projekta, investitor i lokacija')).toHaveCount(0)
      await next(page) // D
      await expect(page.getByText('D1. Čeličara / proizvođač čeličnih konstrukcija / AKZ pogon').first()).toBeVisible()
      for (const [type, title] of [
        ['Investitor / vlasnik objekta', 'D2. Građevinska firma / izvođač / investitor'],
        ['Distributer / trgovina', 'D3. Distributer / trgovina'],
        ['Projektant / konsultant', 'izvorni dokument ne definiše dodatna pitanja'],
        ['Čeličara / proizvođač čeličnih konstrukcija', 'D1. Čeličara / proizvođač čeličnih konstrukcija / AKZ pogon'],
      ] as const) {
        for (let i = 0; i < 3; i++) await prev(page)
        await page.locator('#f-q5').selectOption(type)
        for (let i = 0; i < 3; i++) await next(page)
        await expect(page.getByText(title).first(), type).toBeVisible()
      }
      await page.screenshot({ path: shotPath(info.project.name, `${d.name}-section-d`), fullPage: true })

      // Sticky step controls stay reachable while scrolled through a long section
      await page.mouse.wheel(0, 600)
      await expect(page.getByRole('button', { name: 'Sledeće', exact: true })).toBeInViewport()

      // Draft survives refresh and navigation away/back
      await page.waitForTimeout(800) // autosave debounce
      await page.reload()
      await expect(page.getByText('D1. Čeličara / proizvođač čeličnih konstrukcija / AKZ pogon').first()).toBeVisible()
      await page.goto('/kupci')
      await page.goto('/novi-izvestaj')
      for (let i = 0; i < 2; i++) await prev(page)
      await expect(page.locator('#f-q11')).toHaveValue(long)

      // Orientation change keeps state and layout
      const { width, height } = d.viewport
      await page.setViewportSize({ width: height, height: width })
      await noLayoutProblems(page, 'landscape')
      await expect(page.locator('#f-q11')).toHaveValue(long)
      await page.screenshot({ path: shotPath(info.project.name, `${d.name}-landscape`) })
      await page.setViewportSize({ width, height })

      // Virtual keyboard approximation: focused field stays visible above the sticky controls
      await page.locator('#f-q11').focus()
      await page.setViewportSize({ width, height: Math.round(height * 0.55) })
      await page.locator('#f-q11').scrollIntoViewIfNeeded()
      const covered = await page.locator('#f-q11').evaluate((el) => {
        const r = el.getBoundingClientRect()
        const hit = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + 20, window.innerHeight - 1))
        return !(hit && (hit === el || el.contains(hit)))
      })
      expect(covered, 'focused field not covered').toBe(false)
      await page.setViewportSize({ width, height })

      // Review and submit (double tap → one report)
      for (let i = 0; i < 5; i++) await next(page) // B → C, D, E, F, G
      await page.getByRole('button', { name: 'Pregled', exact: true }).click()
      await expect(page.getByText('Pregled izveštaja pre slanja')).toBeVisible()
      await noLayoutProblems(page, 'review with long text')
      await page.screenshot({ path: shotPath(info.project.name, `${d.name}-review`), fullPage: true })
      await page.getByRole('button', { name: 'Pošalji izveštaj' }).dblclick()
      await expect(page.getByRole('heading', { name: 'Izveštaj je uspešno poslat' })).toBeVisible()
      const reportId = (await page.locator('text=/IZV-\\d{5}/').first().innerText()).match(/IZV-\d{5}/)![0]
      await page.screenshot({ path: shotPath(info.project.name, `${d.name}-success`) })

      // PDF: valid file with the embedded official logo
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Preuzmi PDF' }).click()])
      const pdfPath = shotPath(info.project.name, `${d.name}-${reportId}`).replace(/\.png$/, '.pdf')
      await download.saveAs(pdfPath)
      const pdf = fs.readFileSync(pdfPath)
      expect(pdf.subarray(0, 4).toString()).toBe('%PDF')
      expect(pdf.includes('/Subtype /Image'), 'PDF embeds the logo image').toBe(true)

      await page.getByRole('button', { name: 'Pregled izveštaja' }).click()
      await noLayoutProblems(page, 'report detail with long text')
      expect(await reportCount(page)).toBe(before + 1)

      // Follow-up from Q35 exists and can be completed on the device
      await page.goto('/obaveze?tab=upcoming')
      const item = page.locator('li', { hasText: 'Demo Steel Systems d.o.o.' }).filter({ hasText: /Predstoje/ }).first()
      await expect(item).toBeVisible()
      await page.getByRole('button', { name: 'Označi kao završeno' }).first().click()
      await page.getByLabel('Napomena o završetku').fill('Završeno sa telefona.')
      await noLayoutProblems(page, 'complete obligation dialog')
      await page.getByRole('button', { name: 'Završi obavezu' }).click()
      await expect(page.getByText('Obaveza je završena').first()).toBeVisible()
    })

    test('report correction keeps history; admin dashboard and analytics on device', async ({ page }) => {
      await fresh(page)
      await page.goto('/izvestaji/IZV-00001')
      await page.getByRole('button', { name: 'Ispravka' }).click()
      await next(page)
      await page.locator('#f-q11').fill('Ispravljen opis potreba (QA).')
      for (let i = 0; i < 5; i++) await next(page)
      await page.getByRole('button', { name: 'Pregled', exact: true }).click()
      await page.locator('#corr-reason').fill('Dopuna nakon razgovora sa kupcem.')
      await page.getByRole('button', { name: 'Sačuvaj ispravku' }).click()
      await expect(page.getByText('Dopuna nakon razgovora sa kupcem.').first()).toBeVisible()
      await expect(page.getByText(/Ispravka 1 ·/)).toBeVisible()
      await noLayoutProblems(page, 'revision history')

      for (const path of ['/', '/analitika']) {
        await page.goto(path)
        await expect(page.locator('main h1').first()).toBeVisible()
        await page.waitForTimeout(300)
        await noLayoutProblems(page, `admin ${path}`)
      }
    })
  })
}
