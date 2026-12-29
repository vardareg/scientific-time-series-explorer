import { readFile } from 'node:fs/promises'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: RegExp) => page.getByRole('button', { name })

async function compare(page: Page, first: RegExp, second: RegExp) {
  await button(page, first).click()
  await button(page, second).click()
}

async function applyMonth(page: Page, name: RegExp) {
  await button(page, /Date range/i).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name }).click()
  await dialog.getByRole('button', { name: /Apply dates/i }).click()
  await expect(dialog).toBeHidden()
}

async function checkLayout(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth - root.clientWidth
  })
  expect(overflow, 'The viewport should not scroll horizontally').toBeLessThanOrEqual(1)
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Compare cities' })).toBeVisible()
})

test('June comparison retains the dates when the cities are swapped', async ({ page }) => {
  await compare(page, /^İzmir/, /^Ankara/)
  await applyMonth(page, /^June/)
  await checkLayout(page)
  await button(page, /View daily values/i).click()
  const table = page.getByRole('table')
  await expect(table.getByRole('columnheader')).toHaveText([/Date/, /İzmir/, /Ankara/])
  const june15 = table.getByRole('row', { name: /^15 Jun 2025/ })
  await expect(june15.getByRole('cell')).toContainText([/25\.6/, /20\.7/])
  await button(page, /Back to chart/i).click()
  await button(page, /^Swap/).click()
  await button(page, /View daily values/i).click()
  await expect(table.getByRole('columnheader')).toHaveText([/Date/, /Ankara/, /İzmir/])
  await expect(june15.getByRole('cell')).toContainText([/20\.7/, /25\.6/])
  await expect(table.locator('tbody tr')).toHaveCount(30)
})

test('only İstanbul has two unavailable daily values in November', async ({ page }) => {
  await compare(page, /^İzmir/, /^İstanbul/)
  await applyMonth(page, /^November/)
  await button(page, /View daily values/i).click()
  const table = page.getByRole('table')
  await expect(table.locator('tbody tr')).toHaveCount(30)
  await expect(table.getByRole('columnheader')).toHaveText([/Date/, /İzmir/, /İstanbul/])
  const gaps = table.getByRole('row').filter({ hasText: /Unavailable/i })
  await expect(gaps).toHaveText([/^3 Nov 2025.*17\.2.*Unavailable/, /^4 Nov 2025.*13\.4.*Unavailable/])
  await checkLayout(page)
})

test('summer preview exports all 92 days with blank Van readings on 20–22 July', async ({ page }) => {
  await compare(page, /^Antalya/, /^Van/)
  await button(page, /^Summer$/).click()
  await button(page, /Download CSV/i).click()
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(7)
  await checkLayout(page)
  const pending = page.waitForEvent('download')
  await button(page, /Export CSV/i).click()
  const download = await pending
  expect(download.suggestedFilename()).toMatch(/\.csv$/i)
  const text = await readFile(await download.path(), 'utf8')
  const [header, ...rows] = text.trim().split(/\r?\n/)
  expect(header).toMatch(/^Date,Antalya.*?,Van/)
  expect(rows).toHaveLength(92)
  expect(rows[0]).toMatch(/^2025-06-01,27\.6,16\.3$/)
  expect(rows.at(-1)).toMatch(/^2025-08-31,/)
  expect(rows.filter(row => row.endsWith(','))).toEqual([
    '2025-07-20,29.4,', '2025-07-21,30.4,', '2025-07-22,28.7,',
  ])
})

test('dialogs prevent duplicate cities and discard pending dates on cancellation', async ({ page }) => {
  await button(page, /^İzmir/).click()
  const city = button(page, /^City 2/)
  const dialog = page.getByRole('dialog')
  await city.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: /^İzmir/, disabled: false })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(city).toBeFocused()
  await button(page, /^Summer$/).click()
  const range = button(page, /Date range/i)
  await range.click()
  await dialog.getByRole('button', { name: /^January/ }).click()
  await expect(dialog).toContainText(/Date changes not applied/i)
  await dialog.getByRole('button', { name: /Cancel/i }).click()
  await expect(range).toBeFocused()
  await expect(range).toContainText(/1 Jun.*31 Aug 2025/)
  await button(page, /Reset all/i).click()
  await expect(range).toContainText(/1 Jan.*31 Dec 2025/)
  await expect(button(page, /^City 1/)).toBeFocused()
})

for (const view of ['Compare', 'Analytics', 'Cities', 'About']) {
  test(`${view} fits the viewport and passes automated WCAG checks`, async ({ page }) => {
    if (view !== 'Compare') {
      await page.getByRole('navigation').getByText(view, { exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Compare cities' })).toBeHidden()
    }
    await checkLayout(page)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([])
  })
}
