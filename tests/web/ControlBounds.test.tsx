import { expect, test } from '@playwright/test'
import { tabStopKey } from '../a11y/keys'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'ControlBoundsCase', type: 'useCase' })
})

for (const name of ['Native', 'Drawn']) {
  test(`${name} radios own the bottom edge of their target`, async ({ page }) => {
    const group = page.getByRole('radiogroup', { name })
    const first = group.getByRole('radio', { name: 'Save' })
    const target = name === 'Native' ? first.locator('..') : first
    const box = (await target.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(24)
    expect(box.width).toBeGreaterThanOrEqual(24)
    await group.getByRole('radio', { name: 'Details' }).click()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 1)
    await expect(first).toBeChecked()
  })
}

test('Tab reaches a plain ListItem and Enter and Space activate it once each', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Change switch' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /Save Details/ })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('output')).toHaveText('1')
  await page.keyboard.press('Space')
  await expect(page.locator('output')).toHaveText('2')
})

test('a controlled RTL switch moves left inside the track and back', async ({ page }) => {
  const track = (await page.getByRole('switch', { name: 'Enabled' }).boundingBox())!
  const knob = page.locator('#knob')
  const before = (await knob.boundingBox())!
  await page.getByRole('button', { name: 'Change switch' }).click()
  await expect.poll(async () => (await knob.boundingBox())!.x).toBeLessThan(before.x)
  expect((await knob.boundingBox())!.x).toBeGreaterThanOrEqual(track.x)
  await page.getByRole('button', { name: 'Change switch' }).click()
  await expect.poll(async () => (await knob.boundingBox())!.x).toBe(before.x)
})

test('a switch inherits HTML direction and honors an explicit override', async ({
  page,
}) => {
  const inherited = page.locator('#inherited-knob')
  const overridden = page.locator('#overridden-knob')
  const initialRight = (await inherited.boundingBox())!.x
  const initialLeft = (await overridden.boundingBox())!.x
  await page.getByRole('button', { name: 'Change switch' }).click()
  await expect
    .poll(async () => (await inherited.boundingBox())!.x)
    .toBeLessThan(initialRight)
  await expect
    .poll(async () => (await overridden.boundingBox())!.x)
    .toBeGreaterThan(initialLeft)
})

test('the default slider reserves room for its thumb', async ({ page }) => {
  const rail = (await page.locator('#rail').boundingBox())!
  const thumb = (await page.getByRole('slider').boundingBox())!
  expect(rail.height).toBeGreaterThanOrEqual(24)
  expect(thumb.y).toBeGreaterThanOrEqual(rail.y)
  expect(thumb.y + thumb.height).toBeLessThanOrEqual(rail.y + rail.height)
})

test('RTL slider endpoints mirror the thumb inset at both ends', async ({ page }) => {
  const thumb = page.getByRole('slider', { name: 'Volume' })
  const track = page.locator('#rail [data-slider-track]')
  for (const dir of ['ltr', 'rtl'] as const) {
    await page.evaluate((direction) => {
      document.documentElement.dir = direction
    }, dir)
    for (const key of ['Home', 'End']) {
      await thumb.press(key)
      await expect(thumb).toHaveAttribute('aria-valuenow', key === 'Home' ? '0' : '100')
      await expect(thumb).toHaveCSS('direction', dir)
      const rail = (await track.boundingBox())!
      const mark = (await thumb.boundingBox())!
      const center = mark.x + mark.width / 2
      const left = (dir === 'ltr') === (key === 'Home')
      const inset = left ? center - rail.x : rail.x + rail.width - center
      expect.soft(inset, `${dir} ${key}`).toBeCloseTo(mark.width / 4)
    }
  }
})

test('compact fields own all four corners of their 24 px targets beside other rows', async ({
  page,
}) => {
  const ownsCorners = (node: Element) => {
    node.scrollIntoView({ block: 'center' })
    const { x, y, width, height } = node.getBoundingClientRect()
    return [-11.5, 11.5].every((dx) =>
      [-11.5, 11.5].every((dy) =>
        node.contains(document.elementFromPoint(x + width / 2 + dx, y + height / 2 + dy))
      )
    )
  }
  for (const name of ['Inherited', 'Overridden']) {
    const control = page.getByRole('switch', { name })
    expect.soft(await control.evaluate(ownsCorners), name).toBe(true)
  }
  await setupPage(page, { name: 'FieldModesCase', type: 'useCase' })
  for (const role of ['checkbox', 'switch']) {
    const field = page.locator(`[role="${role}"][aria-readonly="true"]`)
    expect.soft(await field.evaluate(ownsCorners), role).toBe(true)
  }
})

test('a long localized toggle label wraps inside its group with sizing disabled', async ({
  page,
}) => {
  const action = page.getByRole('button', { name: /Benachrichtigung/ })
  const group = page.getByRole('group').filter({ has: action })
  const bounds = (await group.boundingBox())!
  const label = (await action.getByText(/Benachrichtigung/).boundingBox())!
  expect(label.x).toBeGreaterThanOrEqual(bounds.x)
  expect(label.x + label.width).toBeLessThanOrEqual(bounds.x + bounds.width)
})

test('Tab reaches the selected native radio and arrow keys move to its sibling', async ({
  page,
}) => {
  const group = page.getByRole('radiogroup', { name: 'Native' })
  await page
    .getByRole('radiogroup', { name: 'Drawn' })
    .getByRole('radio', { name: 'Save' })
    .focus()
  await page.keyboard.press(tabStopKey(page, 'Tab'))
  await expect(group.getByRole('radio', { name: 'Save' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(group.getByRole('radio', { name: 'Details' })).toBeChecked()
})
