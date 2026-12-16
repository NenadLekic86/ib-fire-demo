import { test, expect, VIEWPORTS, isTouch, fresh, layoutProblems, smallTargets, expectLogo, shotPath } from './fixtures'
import type { Page } from '@playwright/test'

// Representative sizes get screenshots (Edge only, to keep the evidence set readable).
const SHOT_SIZES = new Set(['360x800', '390x844', '844x390', '820x1180', '1024x768', '1440x900', '1920x1080'])

const ADMIN_PAGES = ['/', '/analitika', '/izvestaji', '/izvestaji/IZV-00001', '/kupci', '/kupci/CUS-001', '/prilike', '/obaveze', '/zaposleni', '/dokumenti', '/aktivnosti', '/podesavanja']
const EMPLOYEE_PAGES = ['/', '/izvestaji', '/kupci', '/prilike', '/obaveze', '/moj-nalog']

async function role(page: Page, name: 'Prikaz komercijaliste' | 'Prikaz administratora') {
  const toggle = page.getByRole('radio', { name }).filter({ visible: true }).first()
  if (await toggle.count()) return toggle.click()
  // Narrow screens: the role switcher lives in the navigation drawer
  await page.getByRole('button', { name: 'Otvori meni' }).click()
  await page.getByRole('dialog').getByRole('radio', { name }).click()
  await page.keyboard.press('Escape')
}

for (const v of VIEWPORTS) {
  const size = `${v.w}x${v.h}`
  test.describe(`${v.kind} ${size}`, () => {
    test.use({ viewport: { width: v.w, height: v.h }, hasTouch: isTouch(v), isMobile: isTouch(v) })

    test(`layout, branding and wizard at ${size}`, async ({ page }, info) => {
      const shoot = SHOT_SIZES.has(size) && info.project.name === 'edge'
      const shot = async (name: string, fullPage = false) => { if (shoot) await page.screenshot({ path: shotPath(info.project.name, `${size}-${name}`), fullPage }) }
      const check = async (where: string) => {
        await page.waitForTimeout(150)
        expect.soft(await layoutProblems(page), `layout @ ${where}`).toEqual([])
        if (isTouch(v)) expect.soft(await smallTargets(page), `touch targets @ ${where}`).toEqual([])
      }

      await fresh(page)
      await expectLogo(page)
      await shot('01-admin-dashboard', true)
      for (const path of ADMIN_PAGES) {
        await page.goto(path)
        await expect(page.locator('main h1').first(), path).toBeVisible()
        await expect(page.getByText('Stranica nije pronađena')).toHaveCount(0)
        await check(`admin ${path}`)
        if (path === '/analitika') await shot('02-analytics', true)
      }

      if (v.w < 1024) {
        await page.goto('/')
        await page.getByRole('button', { name: 'Otvori meni' }).click()
        const drawer = page.getByRole('dialog')
        await expect(drawer.getByRole('link', { name: 'Kupci' })).toBeVisible()
        await expect(drawer.locator('img[alt="Firestop Internacional"]')).toBeVisible()
        await shot('03-mobile-nav')
        await drawer.getByRole('link', { name: 'Kupci' }).click()
        await expect(page).toHaveURL(/\/kupci$/)
        await expect(page.getByRole('dialog')).toHaveCount(0)
      }

      // Administrator opening the report form (submits on behalf of an employee)
      await page.goto('/novi-izvestaj')
      await expect(page.locator('#adm-emp')).toBeVisible()
      await check('admin wizard')

      await role(page, 'Prikaz komercijaliste')
      await page.goto('/')
      await expect(page.locator('main h1').first()).toContainText('Milan')
      await shot('04-employee-dashboard', true)
      for (const path of EMPLOYEE_PAGES) {
        await page.goto(path)
        await expect(page.locator('main h1').first(), path).toBeVisible()
        await check(`employee ${path}`)
      }

      // Report wizard: customer search, demo fill, every section, review
      await page.goto('/novi-izvestaj')
      await page.locator('#f-q3').click()
      await page.getByLabel('Pretraga kupaca').fill('Beograd')
      await expect(page.getByRole('listbox').getByRole('option').first()).toBeVisible()
      await shot('05-customer-search')
      await page.getByRole('listbox').getByRole('option').first().click()
      await expect(page.locator('#f-q5')).not.toHaveValue('')
      await page.getByRole('button', { name: 'Popuni demo podacima' }).click()
      await check('wizard A')
      await shot('06-wizard-section-a')
      for (const s of ['B', 'C', 'D', 'E', 'F', 'G']) {
        await page.getByRole('button', { name: 'Sledeće', exact: true }).click()
        await check(`wizard ${s}`)
        if (s === 'D') await shot('07-customer-specific-questions', true)
      }
      await page.getByRole('button', { name: 'Pregled', exact: true }).click()
      await expect(page.getByText('Pregled izveštaja pre slanja')).toBeVisible()
      await check('wizard review')
      await shot('08-final-review')

      await page.goto('/izvestaji/IZV-00001')
      await check('report detail')
      await shot('09-completed-report', true)
    })
  })
}
