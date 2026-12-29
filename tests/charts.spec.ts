import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test('keyboard readings, trailing average and signed daily difference', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: /^İzmir/ }).click()
  await page.getByRole('button', { name: /^Ankara/ }).click()
  await page.getByRole('button', { name: /^Date range/ }).click()
  await page.getByRole('button', { name: /^June/ }).click()
  await page.getByRole('button', { name: /Apply dates/ }).click()
  const slider = page.getByRole('slider')
  async function june15() {
    for (const key of ['Home', 'PageUp', 'PageUp']) await slider.press(key)
  }
  await june15()
  await expect(slider).toHaveAttribute('aria-valuetext', /15 Jun 2025.*25\.6.*20\.7/)
  await page.getByRole('button', { name: '7 days' }).click()
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuetext', /Unavailable/)
  await slider.press('PageUp')
  await expect(slider).not.toHaveAttribute('aria-valuetext', /Unavailable/)
  await page.getByRole('button', { name: 'Difference' }).click()
  await expect(page.getByRole('heading', { name: 'Daily difference' })).toBeVisible()
  await june15()
  await expect(slider).toHaveAttribute('aria-valuetext', /15 Jun 2025.*4\.9 °C/)
  await page.getByRole('button', { name: /Back to chart/ }).click()
  await page.getByRole('button', { name: /Swap/ }).click()
  await page.getByRole('button', { name: 'Difference' }).click()
  await expect(page.getByRole('heading', { name: 'Daily difference' })).toBeVisible()
  await june15()
  await expect(slider).toHaveAttribute('aria-valuetext', /15 Jun 2025.*-4\.9 °C/)
})

test('dark theme survives navigation and reload, profiles start a new comparison', async ({ page }) => {
  await page.goto('./#/cities')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute('aria-pressed', 'true')
  const result = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map(item => item.id)).toEqual([])
  await page.getByRole('button', { name: 'Compare Van' }).click()
  await expect(page.getByRole('button', { name: /^City 1/ })).toHaveText('Van')
  await page.getByRole('button', { name: /^City 2/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^İstanbul/ }).click()
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuemax', '365')
})

test('all five analysis tabs work with arrow keys', async ({ page }) => {
  await page.goto('./#/analytics')
  const tab = page.getByRole('tab', { selected: true })
  for (const title of ['Monthly means', 'Distribution', 'Calendar heatmap', 'Correlations', 'Statistics']) {
    await tab.press('ArrowRight')
    await expect(tab).toHaveText(title)
    await expect(page.getByRole('table', { name: title })).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(6)
  }
})
