import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

async function pressAboveFrame(page: Page, id: string, name: string) {
  const target = page.getByTestId(id)
  await expect(target).toHaveAccessibleName(name)
  await target.click({ trial: true })
  const box = await target.boundingBox()
  if (!box) throw Error(`Missing frame for ${id}`)
  expect(box.height, id).toBeLessThan(23)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 - 11.5)
}

test('exposes visible text and explicit names on the interactive elements', async ({
  page,
}) => {
  await setupPage(page, { name: 'PressTargetCase', type: 'useCase' })
  const save = page.getByRole('button', { name: 'Save trip', exact: true })
  await expect(save).toHaveAttribute('data-testid', 'trip-button')
  await save.click()
  await expect(page.getByTestId('trip-button')).toHaveAccessibleName('Saved trip')
  await expect(page.getByRole('button', { name: 'Add trip' })).toHaveAttribute(
    'data-testid',
    'count-button'
  )
  await expect(page.getByRole('tab', { name: 'saved' })).toHaveAttribute(
    'data-testid',
    'trip-tab-saved'
  )
})

test('keeps compact visuals and accepts the four corners of the 24 px target', async ({
  page,
}) => {
  await setupPage(page, { name: 'PressTargetCase', type: 'useCase' })
  const button = page.getByTestId('count-button')
  await expect(button).toBeVisible()
  const box = await button.boundingBox()
  if (!box) throw Error('Missing button frame')
  expect(box).toMatchObject({ width: 16, height: 16 })
  const tab = page.getByTestId('trip-tab-saved')
  expect(await tab.boundingBox()).toMatchObject({ width: 64, height: 40 })
  let count = 0
  for (const x of [-11.5, 11.5]) {
    for (const y of [-11.5, 11.5]) {
      await page.mouse.click(box.x + box.width / 2 + x, box.y + box.height / 2 + y)
      await expect(page.getByTestId('trip-count')).toHaveText(String(++count))
    }
  }
})

test('keeps each control target hittable across the size scale', async ({ page }) => {
  await setupPage(page, { name: 'ControlSizesCase', type: 'useCase' })
  for (const size of ['default', 'xs', 'sm', 'md', 'lg', 'xl']) {
    const names = {
      button: 'Button',
      checkbox: `Checkbox ${size}`,
      radio: `Radio ${size}`,
      select: `Select ${size}`,
      switch: `Switch ${size}`,
      tab: 'Tab',
      toggle: `Toggle ${size}`,
    }
    for (const [family, name] of Object.entries(names)) {
      const id = `sizes-${family}-${size}`
      const control = page.getByTestId(id)
      await control.scrollIntoViewIfNeeded()
      const hits = await control.evaluate((node) => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return [-11.5, 11.5].every((dx) =>
          [-11.5, 11.5].every((dy) =>
            node.contains(
              document.elementFromPoint(x + width / 2 + dx, y + height / 2 + dy)
            )
          )
        )
      })
      expect.soft(hits, id).toBe(true)
      await expect.soft(control).toHaveAccessibleName(name)
    }
  }
})

test('compact breadcrumbs keep readable labels in nested themes', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, { name: 'BreadcrumbsFixture', type: 'useCase', theme })
    const trail = page.getByRole('navigation', { name: 'موقع الدليل' })
    const ratios = await trail.evaluate((nav) => {
      const canvas = document.createElement('canvas').getContext('2d')!
      function luminance(...layers: string[]) {
        canvas.clearRect(0, 0, 1, 1)
        for (const color of layers) {
          canvas.fillStyle = color
          canvas.fillRect(0, 0, 1, 1)
        }
        const [r, g, b] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (channel) => {
          const c = channel / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const layers: string[] = []
      for (let node: Element | null = nav; node; node = node.parentElement) {
        layers.unshift(getComputedStyle(node).backgroundColor)
      }
      const bg = luminance(...layers)
      return Array.from(nav.querySelectorAll('a, [aria-current="page"]'), (label) => {
        const fg = luminance(getComputedStyle(label).color)
        return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
      })
    })
    expect(ratios).toHaveLength(2)
    for (const ratio of ratios) expect.soft(ratio, theme).toBeGreaterThanOrEqual(4.5)
  }
})

test('activates a compact list item and toast actions by their extended targets', async ({
  page,
}) => {
  await setupPage(page, { name: 'PressPartsCase', type: 'useCase' })
  await pressAboveFrame(page, 'trip-item', 'Itinerary')
  await expect(page.getByTestId('part-result')).toHaveText('Selected')
  await page.getByRole('button', { name: 'Show notice' }).click()
  await pressAboveFrame(page, 'notice-action', 'Undo')
  await expect(page.getByTestId('part-result')).toHaveText('Reverted')
  await pressAboveFrame(page, 'notice-close', 'Dismiss notice')
  await expect(page.getByTestId('notice-close')).toBeHidden()
})

test('activates a dialog close and sheet handle by their extended targets', async ({
  page,
}) => {
  await setupPage(page, { name: 'PressPartsCase', type: 'useCase' })
  await page.getByRole('button', { name: 'Show details' }).click()
  await pressAboveFrame(page, 'details-close', 'Done')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('button', { name: 'Show itinerary' }).click()
  await pressAboveFrame(page, 'itinerary-handle', 'Resize itinerary')
  await expect(page.getByTestId('sheet-position')).toHaveText('1')
})

test('activates a dialog close by its extended target', async ({ page }) => {
  await setupPage(page, { name: 'PressPartsCase', type: 'useCase' })
  await page.getByRole('button', { name: 'Show details' }).click()
  await pressAboveFrame(page, 'details-close', 'Done')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('activates a sheet handle by its extended target', async ({ page }) => {
  await setupPage(page, { name: 'PressPartsCase', type: 'useCase' })
  await page.getByRole('button', { name: 'Show itinerary' }).click()
  await expect(page.getByTestId('sheet-position')).toHaveText('0')
  await pressAboveFrame(page, 'itinerary-handle', 'Resize itinerary')
  await expect(page.getByTestId('sheet-position')).toHaveText('1')
})

test('forced colors keep the selected tab visible as the selection and palette change', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await setupPage(page, { name: 'PressTargetCase', type: 'useCase' })
  const nearby = page.getByTestId('trip-tab-nearby')
  const saved = page.getByTestId('trip-tab-saved')
  await expect(nearby).toHaveAttribute('aria-selected', 'true')
  const selected = await nearby.screenshot()
  await saved.click()
  await expect(nearby).toHaveAttribute('aria-selected', 'false')
  expect(await nearby.screenshot()).not.toEqual(selected)
  await page.keyboard.press('ArrowLeft')
  await expect(nearby).toBeFocused()
  await expect(nearby).toHaveAttribute('aria-selected', 'true')
  const save = page.getByTestId('trip-button')
  await save.click()
  await expect(save).toHaveAttribute('aria-pressed', 'true')
  await expect(save).toHaveCSS('border-style', 'solid', { pseudo: 'after' })
  await expect(save).toHaveCSS('pointer-events', 'none', { pseudo: 'after' })
  await page.emulateMedia({ forcedColors: 'none' })
  await expect(save).toHaveCSS('content', 'none', { pseudo: 'after' })
})

test('the sheet handle advances snap points with Enter and Space', async ({ page }) => {
  await setupPage(page, { name: 'PressPartsCase', type: 'useCase' })
  await page.getByRole('button', { name: 'Show itinerary' }).click()
  const handle = page.getByTestId('itinerary-handle')
  await expect(handle).toBeVisible()
  await expect(handle).toHaveRole('button')
  await expect(handle).toHaveAccessibleName('Resize itinerary')
  await expect(handle).toHaveJSProperty('tabIndex', 0)
  const position = page.getByTestId('sheet-position')
  await expect(position).toHaveText('0')
  await handle.press('Enter')
  await expect(position).toHaveText('1')
  await handle.press('Space')
  await expect(position).toHaveText('0')
})
