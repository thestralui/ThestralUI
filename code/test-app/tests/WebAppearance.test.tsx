import { expect, test, type Locator } from '@playwright/test'
import { PNG } from 'pngjs'
import { setupPage } from './test-utils'

function luminance(rgb: ArrayLike<number>) {
  const [r, g, b] = Array.from(rgb, (channel) => {
    const unit = channel / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

async function textColor(element: Locator) {
  return element.evaluate((label) => {
    const context = document.createElement('canvas').getContext('2d')!
    context.fillStyle = getComputedStyle(label).color
    context.fillRect(0, 0, 1, 1)
    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3))
  })
}

function pixel(image: PNG, x: number, y: number) {
  const i = (image.width * y + x) * 4
  return luminance(image.data.subarray(i, i + 3))
}

test('the Glass filter paints its label above the fill in both states', async ({
  page,
}) => {
  await setupPage(page, { name: 'GlassActionsFixture', type: 'useCase' })
  for (const title of ['All stops', 'Bookmarked']) {
    const label = page.getByText(title, { exact: true })
    const image = PNG.sync.read(await label.screenshot())
    const interior: number[] = []
    for (let y = 1; y < image.height - 1; y++) {
      for (let x = 1; x < image.width - 1; x++) interior.push(pixel(image, x, y))
    }
    expect(contrast(Math.max(...interior), Math.min(...interior))).toBeGreaterThanOrEqual(
      4.5
    )
    await label.click()
    await page.mouse.move(0, 0)
  }
})

test('a hidden card action adds no horizontal scroll and appears on focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupPage(page, { name: 'GlassActionsFixture', type: 'useCase' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const move = page.getByRole('button', { name: /Move/ })
  await move.focus()
  await expect(move).toBeInViewport()
  const card = (await page.getByText('Central station', { exact: true }).boundingBox())!
  const action = (await move.boundingBox())!
  expect(action.width).toBeGreaterThanOrEqual(24)
  expect(action.height).toBeGreaterThanOrEqual(24)
  expect(action.y + action.height).toBeCloseTo(card.y, 0)
})

test('the list item keyboard ring stays inside the viewport', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, { name: 'ControlBoundsCase', type: 'useCase', theme })
    const item = page.getByRole('button', { name: /Save Details/ })
    await page.getByRole('button', { name: 'Change switch' }).focus()
    await page.keyboard.press('Tab')
    await expect(item).toBeFocused()
    const box = (await item.boundingBox())!
    const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const x = Math.round(box.x)
    const y = Math.floor(box.y + box.height / 2)
    // This row starts at the left edge. Both pixels must be visible
    // against the row fill, including the outermost pixel of the row.
    expect(x).toBe(0)
    for (const stroke of [x + 1, x + 2]) {
      for (const adjacent of [x, x + 3]) {
        expect
          .soft(contrast(pixel(image, stroke, y), pixel(image, adjacent, y)), theme)
          .toBeGreaterThanOrEqual(3)
      }
    }
  }
})

test('the prominent Glass focus ring contrasts on both sides over artwork', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, {
      name: 'GlassFixture',
      type: 'useCase',
      theme,
      searchParams: { dir: 'rtl' },
    })
    const button = page.getByRole('button', { name: 'Tinted' })
    await page.keyboard.press('Tab')
    await button.focus()
    await expect(button).toBeFocused()
    const box = (await button.boundingBox())!
    const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const cx = Math.floor(box.x + box.width / 2)
    const cy = Math.floor(box.y + box.height / 2)
    // Include both rounded ends, where the gradient changes under the stroke.
    for (const [x, y, dx, dy] of [
      [cx, Math.round(box.y), 0, -1],
      [cx, Math.round(box.y + box.height) - 1, 0, 1],
      [Math.round(box.x), cy, -1, 0],
      [Math.round(box.x + box.width) - 1, cy, 1, 0],
    ]) {
      const sample = (i: number) => pixel(image, x + dx * i, y + dy * i)
      for (const adjacent of [1, 4]) {
        expect
          .soft(contrast(sample(2), sample(adjacent)), theme)
          .toBeGreaterThanOrEqual(3)
      }
    }
  }
})

for (const theme of ['light', 'dark'] as const) {
  test(`the ${theme} prominent Glass title contrasts with its painted tint`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setupPage(page, {
      name: 'GlassFixture',
      type: 'useCase',
      theme,
      searchParams: { dir: theme === 'dark' ? 'rtl' : 'ltr' },
    })
    const button = page.getByRole('button', { name: 'Tinted' })
    await button.hover()
    await page.mouse.down()
    try {
      const foreground = await textColor(button.getByText('Tinted'))
      const alpha = await button.evaluate((node) =>
        Number(getComputedStyle(node).opacity)
      )
      const image = PNG.sync.read(await button.screenshot())
      // Check both ends of the gradient under the pressed title.
      for (const y of [10, image.height - 11]) {
        const x = Math.floor(image.width / 2)
        const background = image.data.subarray(4 * (y * image.width + x))
        const ink = foreground.map((c, i) => alpha * c + (1 - alpha) * background[i])
        expect(contrast(luminance(ink), pixel(image, x, y))).toBeGreaterThanOrEqual(4.5)
      }
    } finally {
      await page.mouse.up()
    }
  })
}

for (const theme of ['light', 'dark'] as const) {
  test(`regular Glass retains ${theme} label contrast when tinted`, async ({ page }) => {
    await setupPage(page, { name: 'GlassFixture', type: 'useCase', theme })
    await page.getByRole('button', { name: 'Tinted' }).click()
    const text = page.getByText('Frosted over the backdrop')
    const box = (await text.boundingBox())!
    const foreground = luminance(await textColor(text))
    const image = PNG.sync.read(await page.screenshot())
    for (let x = Math.ceil(box.x); x < box.x + box.width; x += 4) {
      const ground = pixel(image, x, Math.floor(box.y) - 1)
      expect(contrast(foreground, ground)).toBeGreaterThanOrEqual(4.5)
    }
  })
}

test('a pressed accent button keeps the contrast of its foreground and fill', async ({
  page,
}) => {
  await setupPage(page, { name: 'ThemeFixture', type: 'useCase' })
  const button = page.getByRole('button', { name: 'Change accent' })
  await button.hover()
  await page.mouse.down()
  try {
    const foreground = await textColor(button.getByText('Change accent'))
    const alpha = await button.evaluate((node) => Number(getComputedStyle(node).opacity))
    const surface = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const box = (await button.boundingBox())!
    const background = surface.data.subarray(0, 3)
    const ink = foreground.map((c, i) => alpha * c + (1 - alpha) * background[i])
    const fill = pixel(surface, Math.floor(box.x) + 6, Math.floor(box.y) + 15)
    expect(contrast(luminance(ink), fill)).toBeGreaterThanOrEqual(4.5)
  } finally {
    await page.mouse.up()
  }
})

test('the reset leaves a visible, operable browser checkbox', async ({ page }) => {
  await setupPage(page, { name: 'CoreSystemControlsFixture', type: 'useCase' })
  const checkbox = page.getByRole('checkbox')
  await expect(checkbox).toBeVisible()
  await checkbox.click()
  await expect(checkbox).toBeChecked()
})

test('the select and disclosure leave room for the adjacent targets', async ({
  page,
}) => {
  await setupPage(page, { name: 'CoreSystemControlsFixture', type: 'useCase' })
  const select = (await page.getByRole('combobox').boundingBox())!
  const summary = (await page.locator('summary').boundingBox())!
  const label = (await page.getByText('Show items', { exact: true }).boundingBox())!
  expect.soft(select.height).toBeGreaterThanOrEqual(24)
  expect.soft(summary.height).toBeGreaterThanOrEqual(24)
  expect.soft(summary.y - label.y - label.height / 2).toBeGreaterThanOrEqual(12)
})

test('a field label reserves its hit area without overlapping the next control', async ({
  page,
}) => {
  await setupPage(page, { name: 'FieldModesCase', type: 'useCase' })
  const label = page.locator('label[for]').first()
  const previous = page.getByRole('button').first()
  const field = page.locator('input').first()
  const bounds = (await label.boundingBox())!
  expect.soft(bounds.height).toBeGreaterThanOrEqual(24)
  for (const [node, edge] of [
    [previous, 'bottom'],
    [field, 'top'],
  ] as const) {
    expect
      .soft(
        await node.evaluate((control, side) => {
          const rect = control.getBoundingClientRect()
          const y = side === 'bottom' ? rect.bottom - 1 : rect.top + 1
          return control.contains(
            document.elementFromPoint(rect.left + rect.width / 2, y)
          )
        }, edge),
        edge
      )
      .toBe(true)
  }
})

test('inherited RTL progress starts at its supplied value on the first frame', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const observe = new MutationObserver(() => {
      if (!document.body) return
      document.documentElement.dir = 'rtl'
      observe.disconnect()
    })
    observe.observe(document, { childList: true, subtree: true })
    function firstFrame() {
      const track = document.querySelector('[data-testid="progress"]')
      const fill = document.querySelector('[data-testid="progress-indicator"]')
      if (!track || !fill) return void requestAnimationFrame(firstFrame)
      const bounds = track.getBoundingClientRect()
      const edge = fill.getBoundingClientRect().left
      track.setAttribute(
        'data-first-fraction',
        String((bounds.right - edge) / bounds.width)
      )
    }
    requestAnimationFrame(firstFrame)
  })
  await setupPage(page, {
    name: 'ProgressFirstPaint',
    type: 'useCase',
    searchParams: { dir: 'rtl' },
  })
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const fraction = await page.getByTestId('progress').getAttribute('data-first-fraction')
  expect(Number(fraction)).toBeCloseTo(0.6, 2)
})

test('the Glass range paints a contrasting rail', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, { name: 'GlassSystemInputsFixture', type: 'useCase', theme })
    const volume = page.getByLabel('Volume', { exact: true })
    await expect(volume).toHaveValue('4')
    const range = PNG.sync.read(await volume.screenshot())
    const x = Math.floor(range.width / 4)
    const mid = Math.floor(range.height / 2)
    const pageColor = pixel(range, x, 4)
    expect
      .soft(contrast(pageColor, pixel(range, x, mid)), theme)
      .toBeGreaterThanOrEqual(3)
    // The thumb is at 4/10 of its travel. Its fill or its native border
    // must be visible above the rail, where the rail cannot pass for it.
    const thumbX = Math.round(8 + 0.4 * (range.width - 16))
    const thumb = [4, 5, 6, 7, 8, 9, 10].map((offset) =>
      contrast(pageColor, pixel(range, thumbX, mid - offset))
    )
    expect.soft(Math.max(...thumb), theme).toBeGreaterThanOrEqual(3)
  }
})

test('the Glass color well paints the selected swatch', async ({ page }) => {
  await setupPage(page, { name: 'GlassSystemInputsFixture', type: 'useCase' })
  const color = page.getByLabel('Reminder color')
  await expect(color).toHaveValue('#3264a8')
  const swatch = PNG.sync.read(await color.screenshot())
  const center = Math.floor(swatch.width / 2)
  const row = Math.floor(swatch.height / 3)
  const offset = 4 * (row * swatch.width + center)
  expect(Array.from(swatch.data.subarray(offset, offset + 3))).toEqual([50, 100, 168])
})

test('the Glass date field has a contrasting edge', async ({ page }) => {
  await setupPage(page, { name: 'GlassSystemInputsFixture', type: 'useCase' })
  const date = page.getByLabel('Reminder date')
  const control = PNG.sync.read(await date.screenshot())
  const x = Math.floor(control.width / 2)
  const surface = pixel(control, x, 4)
  expect(
    Math.max(
      contrast(pixel(control, x, 0), surface),
      contrast(pixel(control, x, 1), surface)
    )
  ).toBeGreaterThanOrEqual(3)
})

test('the unchecked system toggle has a contrasting edge in both themes', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, { name: 'GlassSystemInputsFixture', type: 'useCase', theme })
    const toggle = page.getByRole('switch', { name: 'Enable reminder' })
    await expect(toggle).not.toBeChecked()
    const { x, y, width } = (await toggle.boundingBox())!
    const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const sample = (offset: number) =>
      pixel(image, Math.floor(x + width / 2), Math.floor(y) + offset)
    const pageColor = sample(-6)
    const fill = sample(4)
    // The top pixel can snap to either row for a fractional layout position.
    const edges = [sample(0), sample(1)].map((edge) =>
      Math.min(contrast(edge, pageColor), contrast(edge, fill))
    )
    expect.soft(Math.max(...edges), theme).toBeGreaterThanOrEqual(3)
  }
})

for (const theme of ['light', 'dark'] as const) {
  test(`the checked system toggle contrasts with its thumb and the ${theme} page`, async ({
    page,
  }) => {
    await setupPage(page, { name: 'GlassSystemInputsFixture', type: 'useCase', theme })
    const toggle = page.getByRole('switch', { name: 'Enable reminder' })
    await toggle.check()
    await expect(toggle).toBeChecked()
    const { x, y, width, height } = (await toggle.boundingBox())!
    const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const sample = (fraction: number) =>
      pixel(image, Math.floor(x + width * fraction), Math.floor(y + height / 2))
    const track = sample(0.5)
    expect.soft(contrast(track, sample(0.77)), 'thumb').toBeGreaterThanOrEqual(3)
    expect.soft(contrast(track, sample(1.06)), 'page').toBeGreaterThanOrEqual(3)
  })
}

test('the system toggle has a contrasting keyboard outline', async ({ page }) => {
  await setupPage(page, { name: 'GlassSystemInputsFixture', type: 'useCase' })
  const toggle = page.getByRole('switch', { name: 'Enable reminder' })
  await page.keyboard.press('Tab')
  await toggle.focus()
  await expect(toggle).toBeFocused()
  const box = (await toggle.boundingBox())!
  const image = PNG.sync.read(await page.screenshot())
  const x = Math.floor(box.x + box.width / 2)
  const surface = pixel(image, x, Math.floor(box.y) - 6)
  const edge = [3, 4].map((offset) =>
    contrast(surface, pixel(image, x, Math.floor(box.y) - offset))
  )
  expect(Math.max(...edge)).toBeGreaterThanOrEqual(3)
})

test('the field example uses the nearest readable red on a dark surface', async ({
  page,
}) => {
  await setupPage(page, { name: 'FieldFixture', type: 'useCase', theme: 'dark' })
  await page.getByPlaceholder('Contact address').fill('ada@invalid.test')
  await page.getByPlaceholder('Next field').focus()
  const error = page.getByText('Expected the example.com domain')
  await expect(error).toBeVisible()
  const surface = pixel(PNG.sync.read(await page.screenshot({ scale: 'css' })), 2, 2)
  const ratio = contrast(luminance(await textColor(error)), surface)
  expect(ratio).toBeGreaterThanOrEqual(4.5)
  expect(ratio).toBeLessThan(4.51)
})

test('the trip example keeps its first label and last action reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setupPage(page, { name: 'GlassTripFixture', type: 'useCase' })
  const label = page.getByText('Tram', { exact: true })
  await expect(label).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Show map' }).click()
  await expect(label).toBeInViewport({ ratio: 1 })
  const pass = page.getByRole('button', { name: 'Show transit pass' })
  await pass.scrollIntoViewIfNeeded()
  await expect(pass).toBeInViewport({ ratio: 1 })
})

test('the reset keyboard ring stays at the first passing blue in both themes', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, { name: 'AccordionFixture', type: 'useCase', theme })
    const button = page.getByRole('button').first()
    await page.keyboard.press('Shift')
    await button.focus()
    await expect(button).toHaveCSS('outline-offset', '1px')
    const { x, y, width } = (await button.boundingBox())!
    const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
    const sample = (offset: number) =>
      pixel(image, Math.floor(x + width / 2), Math.round(y) - offset)
    const ratio = contrast(sample(2), sample(4))
    expect(ratio).toBeGreaterThanOrEqual(3)
    expect(ratio).toBeLessThan(3.02)
  }
})

test('the reset keeps theme edges opaque on hover and press', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, { name: 'CheckboxFixture', type: 'useCase', theme })
    const box = page.getByRole('checkbox', { name: 'Flag record' })
    await box.hover()
    await expect(box).toHaveCSS('opacity', '1')
    await page.mouse.down()
    try {
      await expect(box).toHaveCSS('opacity', '1')
      const { x, y, width } = (await box.boundingBox())!
      const image = PNG.sync.read(await page.screenshot({ scale: 'css' }))
      const mid = Math.floor(x + width / 2)
      const edge = pixel(image, mid, Math.round(y))
      const surface = pixel(image, mid, Math.round(y) - 2)
      expect(contrast(edge, surface)).toBeGreaterThanOrEqual(3)
    } finally {
      await page.mouse.up()
    }
  }
})

test('the pressed Glass title stays readable across the full gradient', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const theme of ['light', 'dark'] as const) {
    await setupPage(page, {
      name: 'GlassFixture',
      type: 'useCase',
      theme,
      searchParams: { dir: theme === 'dark' ? 'rtl' : 'ltr' },
    })
    const button = page.getByRole('button', { name: 'Tinted' })
    const label = button.getByText('Tinted')
    await button.click()
    await button.hover()
    await page.mouse.down()
    try {
      const ink = await textColor(label)
      const alpha = await button.evaluate((el) => Number(getComputedStyle(el).opacity))
      const paint = async (color: string) => {
        await label.evaluate((el, value) => {
          el.style.setProperty('color', value, 'important')
        }, color)
        return PNG.sync.read(await button.screenshot())
      }
      // The two reference colors locate every letter, including the ends
      // of the title near the rounded corners. Read the gradient beneath it.
      const white = await paint('white')
      const black = await paint('black')
      const clear = await paint('transparent')
      const ratios: number[] = []
      for (let i = 0; i < clear.data.length; i += 4) {
        if ([0, 1, 2].every((k) => white.data[i + k] > black.data[i + k])) {
          const bg = clear.data.subarray(i, i + 3)
          const fg = ink.map((v, k) => alpha * v + (1 - alpha) * bg[k])
          ratios.push(contrast(luminance(fg), luminance(bg)))
        }
      }
      expect(ratios.length).toBeGreaterThan(0)
      expect(Math.min(...ratios), theme).toBeGreaterThanOrEqual(4.5)
    } finally {
      await page.mouse.up()
    }
  }
})
