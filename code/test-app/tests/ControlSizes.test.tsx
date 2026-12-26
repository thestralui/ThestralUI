import { expect, test, type Locator, type Page } from '@playwright/test'
import { PNG } from 'pngjs'
import { setupPage } from './test-utils'

/**
 * Named sizes: a control is line-height plus padding tall, never a height
 * token. So at every size the frame fits its own text, the sized controls
 * agree on a height, and the icon is the size's icon px.
 */

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const

// the v6 recipe: text line-height + 2 * paddingY + 2px of border
const EXPECTED_HEIGHT = { xs: 26, sm: 34, md: 38, lg: 42, xl: 50 } as const
const EXPECTED_ICON = { xs: 12, sm: 16, md: 16, lg: 16, xl: 20 } as const
// a checkbox/radio/switch box sits a step above the icon square (icon * 1.4) so
// it reads as a control next to its label rather than as a glyph
const EXPECTED_CONTROL = { xs: 17, sm: 20, md: 22, lg: 25, xl: 28 } as const

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'ControlSizesCase', type: 'useCase' })
  const input = page.getByTestId('sizes-input-xs')
  await expect(input).toHaveCSS('font-family', 'Inter')
  expect(
    await input.evaluate(async (el) => {
      const style = getComputedStyle(el)
      const faces = await document.fonts.load(style.fontSize + ' ' + style.fontFamily)
      return faces.some((face) => face.status === 'loaded')
    })
  ).toBe(true)
})

function box(page: Page, testid: string) {
  return page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { width: r.width, height: r.height }
  }, testid)
}

// the frame's border box against the tallest text box inside it. an <input>
// holds no text node, so its own line box is the thing that has to fit.
function measureText(page: Page, testid: string) {
  return page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`)
    if (!el) return null
    const frame = el.getBoundingClientRect().height
    const style = getComputedStyle(el)
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      const lh = Number.parseFloat(style.lineHeight)
      const text = Number.isFinite(lh) ? lh : Number.parseFloat(style.fontSize) * 1.2
      return { frame, text }
    }
    let text = 0
    for (const node of Array.from(el.querySelectorAll('*'))) {
      if (node.children.length === 0 && node.textContent?.trim()) {
        text = Math.max(text, node.getBoundingClientRect().height)
      }
    }
    return { frame, text: text || frame }
  }, testid)
}

test('every sized control fits its own text at every size', async ({ page }) => {
  const tooShort: string[] = []
  for (const size of ['default', ...SIZES]) {
    for (const kind of ['button', 'input', 'select', 'tab', 'label', 'listitem']) {
      const m = await measureText(page, `sizes-${kind}-${size}`)
      expect(m, `${kind} ${size} should render`).not.toBeNull()
      if (m!.frame + 0.5 < m!.text) {
        tooShort.push(`${kind} size=${size}: frame ${m!.frame} < text ${m!.text}`)
      }
    }
  }
  expect(
    tooShort,
    `controls shorter than their own text:\n${tooShort.join('\n')}`
  ).toEqual([])
})

test('button, input, select and toggle share a height at each size', async ({ page }) => {
  for (const size of SIZES) {
    const button = await box(page, `sizes-button-${size}`)
    expect(button!.height, `button ${size}`).toBeCloseTo(EXPECTED_HEIGHT[size], 0)
    for (const kind of ['input', 'select', 'toggle']) {
      const m = await box(page, `sizes-${kind}-${size}`)
      expect(m!.height, `${kind} ${size} matches button`).toBeCloseTo(button!.height, 0)
    }
    const toggle = await box(page, `sizes-toggle-${size}`)
    expect(toggle!.width, `toggle ${size} is square`).toBeCloseTo(toggle!.height, 0)
  }
})

test('the unsized default is md', async ({ page }) => {
  const def = await box(page, 'sizes-button-default')
  const md = await box(page, 'sizes-button-md')
  expect(def!.height).toBeCloseTo(md!.height, 0)
})

test('icons are the size icon px', async ({ page }) => {
  for (const size of SIZES) {
    const icon = await page.evaluate((id) => {
      const svg = document.querySelector(`[data-testid="${id}"] svg`)
      return svg ? svg.getBoundingClientRect().width : null
    }, `sizes-button-${size}`)
    expect(icon, `button ${size} icon`).toBeCloseTo(EXPECTED_ICON[size], 0)
  }
})

test('checkbox, radio and switch read as one control weight', async ({ page }) => {
  for (const size of SIZES) {
    const expected = EXPECTED_CONTROL[size]
    const checkbox = await box(page, `sizes-checkbox-${size}`)
    expect(checkbox!.width, `checkbox ${size}`).toBeCloseTo(expected, 0)
    expect(checkbox!.height, `checkbox ${size} is square`).toBeCloseTo(expected, 0)
    const radio = await box(page, `sizes-radio-${size}`)
    // Adjacent drawn radios reserve the full target in layout, so two
    // neighboring hit areas never overlap at compact sizes.
    const radioSize = Math.max(24, expected)
    expect(radio!.width, `radio ${size}`).toBeCloseTo(radioSize, 0)
    expect(radio!.height, `radio ${size} is square`).toBeCloseTo(radioSize, 0)
    // the switch track is the same square stretched into a pill, so the three
    // sit at the same weight next to each other
    const switchBox = await box(page, `sizes-switch-${size}`)
    expect(switchBox!.height, `switch ${size} track height`).toBeCloseTo(expected, 0)
  }
})

test('size tokens stay geometry', async ({ page }) => {
  // v6 size token 5 is 20px: no control ramp rewrites it, and named sizes no
  // longer size shapes, so only the token-key Square is asserted here
  const square = await box(page, 'sizes-square-5')
  expect(square!.width).toBeCloseTo(20, 0)
})

// Read the painted pixels, including the hover and press opacity from the web reset.
function pixels(png: Buffer) {
  const { width, data } = PNG.sync.read(png)
  return (x: number, y: number) => {
    const i = 4 * (Math.floor(x) + Math.round(y) * width)
    const [r, g, b] = Array.from(data.subarray(i, i + 3), (value) => {
      const c = value / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
}

function contrast(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

for (const theme of ['light', 'dark'] as const) {
  test(`control boundaries reach 3:1 on the ${theme} surface`, async ({ page }) => {
    if (theme === 'dark') {
      await setupPage(page, { name: 'ControlSizesCase', type: 'useCase', theme })
    }
    const sample = async () => pixels(await page.screenshot({ scale: 'css' }))
    const resting = await sample()
    const surface = resting(2, 2)
    for (const kind of ['input', 'select', 'checkbox', 'switch', 'slider']) {
      const control = page.getByTestId(`sizes-${kind}-default`)
      const { x, y, width, height } = (await control.boundingBox())!
      const center = x + width / 2
      const edge = (pixel: ReturnType<typeof pixels>) =>
        contrast(pixel(center, y), surface)
      expect.soft(edge(resting), kind).toBeGreaterThanOrEqual(3)
      // Stock borders should stay close to the AA threshold, including in dark mode.
      expect.soft(edge(resting), kind).toBeLessThan(3.2)
      if (kind === 'slider') {
        // A 120 px rail at 50% leaves a clear sample on each side of the thumb.
        const left = resting(center - 30, y + height / 2)
        const right = resting(center + 30, y + height / 2)
        expect.soft(contrast(left, surface), 'left rail').toBeGreaterThanOrEqual(3)
        expect.soft(contrast(right, surface), 'right rail').toBeGreaterThanOrEqual(3)
        expect.soft(contrast(left, right), 'active range').toBeGreaterThanOrEqual(3)
        expect
          .soft(
            Math.min(contrast(left, surface), contrast(right, surface)),
            'unfilled rail'
          )
          .toBeLessThan(3.2)
      }
      await control.hover()
      expect.soft(edge(await sample()), `${kind} hover`).toBeGreaterThanOrEqual(3)
      if (kind === 'switch' || kind === 'checkbox' || kind === 'slider') {
        await page.mouse.down()
        expect.soft(edge(await sample()), `${kind} pressed`).toBeGreaterThanOrEqual(3)
        await page.mouse.up()
        if (kind === 'slider') continue
        await expect(control).toBeChecked()
        // The checked state identifies the control by its fill.
        const checked = await sample()
        expect
          .soft(contrast(checked(center, y + 4), surface), `${kind} checked`)
          .toBeGreaterThanOrEqual(3)
      }
    }

    await setupPage(page, { name: 'InputsFixture', type: 'useCase', theme })
    const area = page.locator('textarea')
    const { x, y, width } = (await area.boundingBox())!
    const inputs = await sample()
    expect
      .soft(contrast(inputs(x + width / 2, y), inputs(2, 2)), 'textarea')
      .toBeGreaterThanOrEqual(3)
  })
}

async function checkRing(page: Page, control: Locator) {
  const { x, y, width } = (await control.boundingBox())!
  const [offset, stroke] = await control.evaluate((node) => {
    const style = getComputedStyle(node)
    return [parseFloat(style.outlineOffset), parseFloat(style.outlineWidth)]
  })
  expect(stroke).toBeGreaterThan(0)
  const pixel = pixels(await page.screenshot({ scale: 'css' }))
  const center = x + width / 2
  const edge = Math.round(y) - offset
  const ring = pixel(center, edge - 1)
  // Include both the outer surface and the color immediately inside the ring.
  for (const row of [edge - stroke - 1, edge]) {
    expect.soft(contrast(ring, pixel(center, row))).toBeGreaterThanOrEqual(3)
  }
}

test('the pressed slider keyboard ring contrasts with the page and the thumb fill', async ({
  page,
}) => {
  // The compact thumb and the default thumb used by multi-value sliders
  // both carry an inset ring, even while a pointer is held down.
  for (const size of ['xs', 'default']) {
    const thumb = page.getByTestId(`sizes-slider-${size}`)
    await thumb.hover()
    await page.mouse.down()
    try {
      await thumb.press('ArrowRight')
      await expect(thumb).toBeFocused()
      await expect(thumb).toHaveCSS('outline-style', 'solid')
      await checkRing(page, thumb)
    } finally {
      await page.mouse.up()
    }
  }
})

test('the keyboard ring on a brand button contrasts with its fill and the page', async ({
  page,
}) => {
  await setupPage(page, { name: 'ButtonFixture', type: 'useCase' })
  const button = page.getByRole('button', { name: 'Composed icon' })
  await page.keyboard.press('Shift')
  await button.focus()
  await expect(button).toBeFocused()
  await checkRing(page, button)
})

test('the keyboard ring clears the dark outlined button border', async ({ page }) => {
  await setupPage(page, { name: 'ButtonFixture', type: 'useCase', theme: 'dark' })
  const button = page.getByRole('button', { name: 'Outlined' })
  await page.keyboard.press('Shift')
  await button.focus()
  await expect(button).toBeFocused()
  await checkRing(page, button)
})

test('the keyboard ring clears both edges of text fields and the select trigger', async ({
  page,
}) => {
  await setupPage(page, { name: 'InputsFixture', type: 'useCase' })
  await page.keyboard.press('Shift')
  for (const label of ['Title', 'Description']) {
    const field = page.getByLabel(label)
    await field.focus()
    await expect(field).toBeFocused()
    await checkRing(page, field)
  }
  await setupPage(page, { name: 'SelectFixture', type: 'useCase' })
  await page.keyboard.press('Shift')
  const trigger = page.getByRole('combobox')
  await trigger.focus()
  await expect(trigger).toBeFocused()
  await checkRing(page, trigger)
})

test('the keyboard ring clears the chip surface border', async ({ page }) => {
  await setupPage(page, { name: 'ChipFixture', type: 'useCase' })
  const chip = page.getByRole('button', { name: 'Reviewed' })
  await page.keyboard.press('Shift')
  await chip.press('Space')
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await expect(chip).toBeFocused()
  await checkRing(page, chip)
})

test('the keyboard ring contrasts with the page after a control is selected', async ({
  page,
}) => {
  for (const kind of ['checkbox', 'radio', 'switch', 'toggle']) {
    const control = page.getByTestId(`sizes-${kind}-default`)
    await control.press('Space')
    await expect(control).toHaveAttribute(
      kind === 'toggle' ? 'aria-pressed' : 'aria-checked',
      'true'
    )
    await expect(control).toBeFocused()
    await expect(control).toHaveCSS('outline-style', 'solid')
    await checkRing(page, control)
  }
})

test('the keyboard ring on a select option contrasts under the pointer', async ({
  page,
}) => {
  await setupPage(page, { name: 'SelectFixture', type: 'useCase' })
  const trigger = page.getByRole('combobox')
  await trigger.hover()
  await page.mouse.down()
  try {
    const option = page.getByRole('option').first()
    await expect(option).toBeFocused()
    await checkRing(page, option)
  } finally {
    await page.mouse.up()
  }
})

test('the reset preserves the solid keyboard ring and authored overrides', async ({
  page,
}) => {
  await setupPage(page, { name: 'AccordionFixture', type: 'useCase' })
  const trigger = page.getByRole('button').first()
  await page.keyboard.press('Shift')
  await trigger.focus()
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveCSS('outline-style', 'solid')
  await expect(trigger).toHaveCSS('outline-width', '2px')
  await checkRing(page, trigger)
  await page.addStyleTag({ content: 'button:focus-visible { outline: 4px dashed red }' })
  await expect(trigger).toHaveCSS('outline-style', 'dashed')
  await expect(trigger).toHaveCSS('outline-width', '4px')
})

test('the HTML select has a visible border and a solid keyboard ring', async ({
  page,
}) => {
  await setupPage(page, { name: 'NativeFormTargetsCase', type: 'useCase' })
  const select = page.getByRole('combobox', { name: 'Destination' })
  const { x, y, width } = (await select.boundingBox())!
  const pixel = pixels(await page.screenshot({ scale: 'css' }))
  expect.soft(contrast(pixel(x + width / 2, y), pixel(2, 2))).toBeGreaterThanOrEqual(3)
  await page.keyboard.press('Shift')
  await select.focus()
  await expect(select).toHaveCSS('outline-style', 'solid')
  await expect(select).toHaveCSS('outline-width', '2px')
  await checkRing(page, select)
})
