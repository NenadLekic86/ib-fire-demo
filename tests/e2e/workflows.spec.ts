import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'

const SHOTS = process.env.E2E_SHOTS ?? 'test-results/screenshots'
fs.mkdirSync(SHOTS, { recursive: true })

async function fresh(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await expect(page.getByText('DEMO VERZIJA – demonstracioni podaci').filter({ visible: true }).first()).toBeVisible()
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'page must not overflow horizontally').toBeLessThanOrEqual(1)
}

test('client review workflow: admin → employee report → admin sees update', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await fresh(page)

  // 1–2. Admin dashboard
  await expect(page.getByRole('heading', { name: 'Kontrolna tabla' })).toBeVisible()
  const visitsCard = page.getByText('Ukupan broj poseta').locator('xpath=ancestor::a[1]')
  const before = Number((await visitsCard.locator('.text-2xl').innerText()).replace(/\D/g, ''))
  await page.screenshot({ path: `${SHOTS}/01-admin-dashboard-1440.png`, fullPage: true })

  // 3. Switch to employee view
  await page.getByRole('radio', { name: 'Prikaz komercijaliste' }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Milan')
  await page.screenshot({ path: `${SHOTS}/02-employee-dashboard-1440.png`, fullPage: true })

  // 4–5. New report, search customer by code
  await page.getByRole('link', { name: 'Novi izveštaj' }).first().click()
  await page.locator('#f-q3').click()
  await page.getByLabel('Pretraga kupaca').fill('DEMO-1001')
  await page.getByRole('option', { name: /Demo Steel Systems/ }).click()
  await expect(page.locator('#f-q5')).toHaveValue('Čeličara / proizvođač čeličnih konstrukcija')

  // 6. Autofill
  await page.getByRole('button', { name: 'Popuni demo podacima' }).click()
  await expect(page.locator('#f-q4')).not.toHaveValue('')
  await page.screenshot({ path: `${SHOTS}/03-wizard-section-a-1440.png`, fullPage: true })

  // 7. Walk sections; check conditional C and D1
  await page.getByRole('button', { name: /Sledeće/ }).click() // → B
  await page.getByRole('button', { name: /Sledeće/ }).click() // → C
  await page.getByRole('radio', { name: 'Ne', exact: true }).click()
  await expect(page.getByText('Naziv projekta, investitor i lokacija')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Da', exact: true }).click()
  await expect(page.getByText('Naziv projekta, investitor i lokacija')).toBeVisible()
  await page.getByRole('radio', { name: 'Ne', exact: true }).click()
  await page.getByRole('button', { name: /Sledeće/ }).click() // → D
  await expect(page.getByText('D1. Čeličara / proizvođač čeličnih konstrukcija / AKZ pogon')).toBeVisible()
  await expect(page.getByText('Koje vrste konstrukcija/proizvoda obrađuje i za koje namene?')).toBeVisible()
  await page.screenshot({ path: `${SHOTS}/04-wizard-section-d1-1440.png`, fullPage: true })
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Sledeće', exact: true }).click() // → E, F, G
  await page.getByRole('button', { name: 'Pregled', exact: true }).click()
  await expect(page.getByText('Pregled izveštaja pre slanja')).toBeVisible()
  await expect(page.getByText('Nema konkretnog projekta – pitanja 18–26 su preskočena.')).toBeVisible()

  // 8. Submit (double click must not create duplicates)
  await page.getByRole('button', { name: 'Pošalji izveštaj' }).dblclick()
  await expect(page.getByRole('heading', { name: 'Izveštaj je uspešno poslat' })).toBeVisible()
  const reportId = (await page.locator('text=/IZV-\\d{5}/').first().innerText()).match(/IZV-\d{5}/)![0]
  await page.screenshot({ path: `${SHOTS}/05-success-1440.png`, fullPage: true })

  // PDF download works and contains a PDF
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Preuzmi PDF' }).click()])
  expect(download.suggestedFilename()).toBe(`${reportId}_izvestaj_o_obilasku_DEMO.pdf`)
  const pdfPath = `${SHOTS}/${download.suggestedFilename()}`
  await download.saveAs(pdfPath)
  expect(fs.readFileSync(pdfPath).subarray(0, 4).toString()).toBe('%PDF')

  // 9. Open generated report
  await page.getByRole('button', { name: 'Pregled izveštaja' }).click()
  await expect(page.getByRole('heading', { name: new RegExp(`Izveštaj ${reportId}`) })).toBeVisible()
  await page.screenshot({ path: `${SHOTS}/06-report-detail-1440.png`, fullPage: true })

  // Persistence across reload
  await page.reload()
  await expect(page.getByRole('heading', { name: new RegExp(`Izveštaj ${reportId}`) })).toBeVisible()

  // 10–11. Back to admin: statistics updated, report visible exactly once
  await page.getByRole('radio', { name: 'Prikaz administratora' }).first().click()
  await expect(page.getByRole('heading', { name: 'Kontrolna tabla' })).toBeVisible()
  const after = Number((await visitsCard.locator('.text-2xl').innerText()).replace(/\D/g, ''))
  expect(after).toBe(before + 1)
  await page.getByRole('link', { name: 'Svi izveštaji' }).first().click()
  await page.getByLabel('Pretraga').fill(reportId)
  await expect(page.getByText('od 1', { exact: false })).toBeVisible()
  await page.getByRole('link', { name: 'Evidencija aktivnosti' }).first().click()
  await expect(page.getByRole('cell', { name: new RegExp(reportId) }).first()).toBeVisible()
})

test('follow-up completion, customer request approval and reset', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await fresh(page)
  // Complete an overdue obligation
  await page.goto('/obaveze?tab=overdue')
  const overdueTab = page.getByRole('tab', { name: /Istekao rok/ })
  const n0 = Number((await overdueTab.locator('span').innerText()).trim())
  await page.getByRole('button', { name: 'Označi kao završeno' }).first().click()
  await page.getByLabel('Napomena o završetku').fill('Ponuda poslata (e2e).')
  await page.getByRole('button', { name: 'Završi obavezu' }).click()
  await expect(overdueTab.locator('span')).toHaveText(String(n0 - 1))

  // Employee creates customer request, admin approves
  await page.getByRole('radio', { name: 'Prikaz komercijaliste' }).first().click()
  await page.goto('/kupci')
  await page.getByRole('button', { name: 'Novi kupac' }).click()
  await page.getByLabel('Naziv firme *').fill('Demo E2E Gradnja d.o.o.')
  await page.getByLabel('Grad *').fill('Niš')
  await page.getByLabel('Tip kupca *').selectOption('Građevinska firma / izvođač')
  await page.getByLabel('Sagovornik – ime i prezime *').fill('Pera Testić')
  await page.getByLabel('Funkcija sagovornika *').selectOption('Nabavka')
  await page.getByRole('button', { name: 'Pošalji zahtev' }).click()
  await expect(page.getByText('Zahtev za ovog kupca čeka odobrenje administratora.')).toBeVisible()
  await page.getByRole('radio', { name: 'Prikaz administratora' }).first().click()
  await page.goto('/kupci')
  const row = page.locator('li', { hasText: 'Demo E2E Gradnja d.o.o.' })
  await row.getByRole('button', { name: 'Odobri' }).click()
  await expect(row).toHaveCount(0)

  // Reset demo data
  await page.goto('/podesavanja')
  await page.getByRole('button', { name: 'Vrati početne demo podatke' }).click()
  await page.getByRole('button', { name: 'Vrati početne podatke' }).click()
  await page.goto('/kupci')
  await page.getByLabel('Pretraga').fill('E2E Gradnja')
  await expect(page.getByText('Nema kupaca za zadatu pretragu')).toBeVisible()
})

test('feedback can be saved and exported', async ({ page }) => {
  await fresh(page)
  await page.getByRole('button', { name: 'Predlozi i komentari' }).click()
  await page.locator('#fb-text').fill('Predlog: dodati filter po regionu.')
  await page.getByRole('button', { name: 'Sačuvaj komentar' }).click()
  await expect(page.getByText('Predlog: dodati filter po regionu.')).toBeVisible()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Izvezi JSON' }).click()])
  const p = `${SHOTS}/${download.suggestedFilename()}`
  await download.saveAs(p)
  expect(JSON.parse(fs.readFileSync(p, 'utf8')).komentari[0].text).toBe('Predlog: dodati filter po regionu.')
})

test('every navigation item opens a real screen (both roles)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await fresh(page)
  for (const role of ['Prikaz administratora', 'Prikaz komercijaliste']) {
    await page.getByRole('radio', { name: role }).first().click()
    const links = page.getByRole('navigation', { name: 'Glavna navigacija' }).first().getByRole('link')
    const n = await links.count()
    for (let i = 0; i < n; i++) {
      const name = (await links.nth(i).innerText()).trim()
      await links.nth(i).click()
      await expect(page.locator('main h1').first(), `nav: ${name}`).toBeVisible()
      await expect(page.getByText('Stranica nije pronađena')).toHaveCount(0)
      await expect(page.getByText('Ova stranica je deo prikaza administratora')).toHaveCount(0)
    }
  }
})

const VIEWPORTS = [
  [1920, 1080], [1440, 900], [1024, 768], [768, 1024], [390, 844], [360, 740],
] as const

for (const [w, h] of VIEWPORTS) {
  test(`responsive layout ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await fresh(page)
    for (const [path, name] of [['/', 'dashboard'], ['/izvestaji', 'reports'], ['/analitika', 'analytics'], ['/kupci', 'customers']] as const) {
      await page.goto(path)
      await expect(page.locator('main h1').first()).toBeVisible()
      await page.waitForTimeout(300)
      await noHorizontalOverflow(page)
      await page.screenshot({ path: `${SHOTS}/r-${w}-${name}.png`, fullPage: false })
    }
    // Mobile report workflow
    await page.getByRole('radio', { name: 'Prikaz komercijaliste' }).first().click()
    await page.goto('/novi-izvestaj')
    await page.getByRole('button', { name: 'Popuni demo podacima' }).click()
    await noHorizontalOverflow(page)
    await page.screenshot({ path: `${SHOTS}/r-${w}-wizard.png`, fullPage: false })
    if (w < 1024) {
      await page.getByRole('button', { name: 'Otvori meni' }).click()
      await expect(page.getByRole('dialog').getByRole('link', { name: 'Moji izveštaji' })).toBeVisible()
      await page.screenshot({ path: `${SHOTS}/r-${w}-drawer.png` })
    }
  })
}
