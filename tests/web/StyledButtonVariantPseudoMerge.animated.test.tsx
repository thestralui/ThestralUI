import { expect, test, type Page } from '@playwright/test'

import { setupPage } from './test-utils'
import { getPressStyle } from './utils'

async function setupButtons(page: Page, driver?: 'css') {
  await setupPage(page, {
    name: 'StyledButtonVariantPseudoMerge',
    type: 'useCase',
    searchParams: driver ? { animationDriver: driver } : {},
  })
}

test(`pseudo + variant with pseudo should merge`, async ({ page }) => {
  await setupButtons(page)
  const button = page.locator('button#test')
  const pressStyles = await getPressStyle(button, { delay: 3000 })
  expect(pressStyles.backgroundColor).toBe(`rgb(255, 0, 0)`)
  expect(Number.parseFloat(pressStyles.scale)).toBeCloseTo(0.5)
})

test(`animation + pseudo + variant with pseudo should merge`, async ({ page }) => {
  // Exercise precedence between the CSS transition and the variant's press class.
  await setupButtons(page, 'css')
  const button = page.locator('#animated')
  const pressStyles = await getPressStyle(button, { delay: 3000 })
  expect(pressStyles.backgroundColor).toBe(`rgb(255, 0, 0)`)
  expect(Number.parseFloat(pressStyles.scale)).toBeCloseTo(0.5)
})

test(`styled without variants HOC of HOC + pseudo`, async ({ page }) => {
  await setupButtons(page)
  const button = page.locator('#double-styled')
  const pressStyles = await getPressStyle(button, { delay: 3000 })
  expect(pressStyles.backgroundColor).toBe(`rgb(255, 0, 0)`)
  expect(Number.parseFloat(pressStyles.scale)).toBeCloseTo(0.5)
})
