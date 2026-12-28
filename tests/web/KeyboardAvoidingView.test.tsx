import { expect, test } from '@playwright/test'
import { phoneWithTouch, setupPage } from './test-utils'

test.use(phoneWithTouch)

test('a smaller visual viewport leaves the web form layout unchanged', async ({
  page,
}) => {
  await setupPage(page, { type: 'useCase', name: 'KeyboardAvoidingViewCase' })
  const save = page.getByTestId('keyboard-save')
  const pin = page.getByTestId('keyboard-pin')
  await expect(save).toBeVisible()
  await expect(page.getByText('Keyboard closed')).toBeVisible()
  const closed = await save.boundingBox()

  await expect(pin).toHaveAttribute('inputmode', 'numeric')
  await pin.fill('1234')
  await expect(pin).toBeFocused()
  await page.evaluate(() => {
    const viewport = window.visualViewport!
    Object.defineProperty(viewport, 'height', {
      configurable: true,
      value: document.documentElement.clientHeight - 300,
    })
    viewport.dispatchEvent(new Event('resize'))
  })
  await expect(page.getByText('Keyboard open')).toBeVisible()
  expect(await save.boundingBox()).toEqual(closed)

  const description = page.getByTestId('keyboard-description')
  await description.fill('Repair the roof\nReplace the gutters')
  await expect(description).toBeFocused()
  await expect(description).toHaveValue('Repair the roof\nReplace the gutters')
  await save.click()
  await expect(page.getByText('Saved 1')).toBeVisible()
  await page.evaluate(() => {
    Reflect.deleteProperty(window.visualViewport!, 'height')
    window.visualViewport!.dispatchEvent(new Event('resize'))
  })
  await expect(page.getByText('Keyboard closed')).toBeVisible()
  expect(await save.boundingBox()).toEqual(closed)
})
