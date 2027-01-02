import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'ColorPickerCase' })
})

test('the preview survives malformed paste and applies one opaque color', async ({
  page,
  browserName,
  context,
}) => {
  await page.getByTestId('accent').click()
  const hex = page.getByTestId('accent-hex')
  const preview = page.getByTestId('accent-preview')
  const apply = page.getByTestId('accent-apply')
  await hex.fill('#ABCDEF')
  await expect(preview).toHaveCSS('background-color', 'rgb(171, 205, 239)')
  await hex.selectText()
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.evaluate(() => navigator.clipboard.writeText('#ABCDEF88'))
    await hex.press('ControlOrMeta+v')
  } else {
    await page.keyboard.insertText('#ABCDEF88')
  }
  await expect(apply).toBeDisabled()
  await expect(preview).toHaveCSS('background-color', 'rgb(171, 205, 239)')
  await expect(page.getByTestId('accent-edits')).toHaveText('Changes: 0')
  await hex.fill('#A75BCD')
  await apply.click()
  await expect(page.getByTestId('accent-code')).toHaveText('#a75bcd')
  await expect(page.getByTestId('accent-edits')).toHaveText('Changes: 1')
  await expect(page.getByTestId('accent')).toBeFocused()
})

test('slider keys update the draft and Escape restores the original color', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const trigger = page.getByTestId('accent')
  await trigger.click()
  const hex = page.getByTestId('accent-hex')
  await page.getByTestId('accent-red').press('ArrowRight')
  await expect(hex).toHaveValue('#185f82')
  await page.getByTestId('accent-green').press('Home')
  await expect(hex).toHaveValue('#180082')
  await page.getByTestId('accent-blue').press('End')
  await expect(hex).toHaveValue('#1800ff')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.getByTestId('accent-edits')).toHaveText('Changes: 0')
  await trigger.click()
  await expect(hex).toHaveValue('#175f82')
  await page.getByTestId('accent-cancel').click()
  await expect(page.getByTestId('accent-code')).toHaveText('#175f82')
})

test('system input accepts an opaque color and disabled edits stay closed', async ({
  page,
}) => {
  const system = page.getByTestId('highlight')
  await expect(system).toHaveAttribute('type', 'color')
  await system.fill('#e25f31')
  await expect(page.getByTestId('highlight-value')).toHaveText('#e25f31')
  await expect(page.getByTestId('ink')).toBeDisabled()
  await expect(page.getByTestId('paper-code')).toHaveText('#ffffff')
})

test('RTL channels fill from the right and hex codes stay isolated', async ({ page }) => {
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
  })
  for (const id of ['highlight-code', 'highlight-value', 'background-code']) {
    await expect(page.getByTestId(id)).toHaveCSS('direction', 'ltr')
    await expect(page.getByTestId(id)).toHaveCSS('unicode-bidi', 'isolate')
  }
  await page.getByTestId('background').click()
  const hex = page.getByTestId('background-hex')
  await expect(hex).toHaveCSS('direction', 'ltr')
  await expect(hex).toHaveValue('#1f2d3c')
  await expect(page.getByTestId('background-surface')).toContainText('٣١')
  const red = page.getByTestId('background-red')
  await expect(red).toBeVisible()
  await expect(red).toHaveAccessibleName('أحمر')
  const thumb = await red.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const rail = node.closest('[data-slider-root]')!.getBoundingClientRect()
    return {
      onRight: box.left + box.width / 2 > rail.left + rail.width / 2,
      round: parseFloat(getComputedStyle(node).borderTopLeftRadius) >= box.width / 2,
    }
  })
  expect(thumb).toEqual({ onRight: true, round: true })
  await red.press('ArrowLeft')
  await expect(hex).toHaveValue('#202d3c')
  await red.press('ArrowRight')
  await expect(hex).toHaveValue('#1f2d3c')
})
