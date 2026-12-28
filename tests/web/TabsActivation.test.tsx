import { expect, test } from '@playwright/test'

import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'TabsFixture', type: 'useCase' })
})

test('tabs automatically activate when a tab receives focus', async ({ page }) => {
  const connections = page.getByRole('tab', { name: 'Connections' })

  await connections.focus()

  await expect(connections).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('Connections', { exact: true }).last()).toBeVisible()
})

test('tab order and arrow navigation follow the inherited document direction', async ({
  page,
}) => {
  const profile = page.getByRole('tab', { name: 'Profile' })
  const connections = page.getByRole('tab', { name: 'Connections' })
  const positions = () =>
    page
      .getByRole('tab')
      .evaluateAll((tabs) => tabs.map((tab) => tab.getBoundingClientRect().left))

  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  await expect(profile).toHaveCSS('direction', 'rtl')
  const [first, second] = await positions()
  expect(first).toBeGreaterThan(second)
  await profile.press('ArrowLeft')
  await expect(connections).toBeFocused()

  await page.evaluate(() => {
    document.documentElement.dir = 'ltr'
  })
  const [start, next] = await positions()
  expect(start).toBeLessThan(next)
  await connections.press('ArrowLeft')
  await expect(profile).toBeFocused()
})

test('tab button edges are not rounded', async ({ page }) => {
  const tabs = page.getByRole('tab')
  const count = await tabs.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    const tab = tabs.nth(i)
    const borderRadius = await tab.evaluate((el) => getComputedStyle(el).borderRadius)
    // tab buttons must not have rounded edges
    expect(borderRadius === '0px' || borderRadius === '').toBe(true)
  }
})
