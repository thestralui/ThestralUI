import { expect, test, type Locator } from '@playwright/test'

import { setupPage } from './test-utils'

function labelContrast(button: Locator) {
  return button.evaluate((element) => {
    const canvas = document.createElement('canvas').getContext('2d')!
    const luminance = (color: string) => {
      canvas.fillStyle = color
      canvas.fillRect(0, 0, 1, 1)
      const [r, g, b] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (channel) => {
        const unit = channel / 255
        return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ground = luminance(getComputedStyle(element).backgroundColor)
    const ink = luminance(getComputedStyle(element.querySelector('span')!).color)
    return (Math.max(ground, ink) + 0.05) / (Math.min(ground, ink) + 0.05)
  })
}

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'ButtonSkin', type: 'useCase' })
})

test('uses button behavior without framework aesthetics', async ({ page }) => {
  const button = page.getByTestId('button-skin-default')

  await expect(button).toHaveAttribute('role', 'button')
  await expect(button).toHaveAttribute('tabindex', '0')
  await expect(button).toHaveAttribute('type', 'button')
  // the default named size (md): 20px line + 8px padding each side + 1px border
  await expect(button).toHaveCSS('height', '38px')
  expect(await button.evaluate((element) => element.tagName)).toBe('BUTTON')

  await button.click()
  await expect(page.getByTestId('button-skin-press-count')).toHaveText('presses:1')
})

test('large text keeps both side insets and wraps inside narrow buttons', async ({
  page,
}) => {
  const button = page.getByTestId('variant-filled')
  const insets = () =>
    button.evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.paddingInlineStart, style.paddingInlineEnd].map(parseFloat)
    })
  const normal = await insets()
  expect(Math.min(...normal)).toBeGreaterThan(0)
  await page.addStyleTag({
    content: `
      html { font-size: 200% !important }
      button span { font-size: 1rem !important; line-height: 1.3 !important }
      [data-testid="button-skin-wrapped"] { max-width: 80px !important }
    `,
  })
  await expect(page.locator('html')).toHaveAttribute('data-ax-reflow', '')
  await expect.poll(insets).toEqual(normal)
  const narrow = page.getByTestId('button-skin-wrapped')
  await expect(narrow).toHaveCSS('width', '80px')
  const lines = await narrow.evaluate((element) => {
    const bounds = element.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(element.querySelector('span')!)
    return Array.from(range.getClientRects(), (line) => ({
      left: line.left - bounds.left,
      right: bounds.right - line.right,
      top: line.top - bounds.top,
      bottom: bounds.bottom - line.bottom,
    }))
  })
  expect(lines.length).toBeGreaterThan(1)
  for (const line of lines) {
    expect(Math.min(line.left, line.right)).toBeGreaterThanOrEqual(
      Math.min(...normal) - 1
    )
    expect(Math.min(line.top, line.bottom)).toBeGreaterThanOrEqual(-1)
  }
})

test('host button resets preserve control padding, borders and fill', async ({
  page,
}) => {
  const button = page.getByTestId('button-skin-default')
  const surface = page.getByTestId('stroke-surface')
  const controls = [
    button,
    surface.getByRole('checkbox'),
    surface.getByRole('switch'),
    surface.getByRole('radio'),
    surface.getByLabel('Region'),
  ]
  const styles = () =>
    Promise.all(
      controls.map((control) =>
        control.evaluate((element) => {
          const style = getComputedStyle(element)
          return [style.padding, style.borderTop, style.backgroundColor]
        })
      )
    )
  const before = await styles()
  await page.addStyleTag({ content: ':where(button) { background: red }' })
  expect(await styles()).toEqual(before)
  await page.addStyleTag({ content: 'button { all: unset }' })
  expect(await styles()).toEqual(before)
  await page.addStyleTag({ content: 'button.host-action { background: red }' })
  await button.evaluate((element) => element.classList.add('host-action'))
  await expect(button).toHaveCSS('background-color', 'rgb(255, 0, 0)')
})

test('disables press and focus behavior', async ({ page }) => {
  const button = page.getByTestId('button-skin-disabled')

  await expect(button).toBeDisabled()
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await expect(button).toHaveAttribute('tabindex', '-1')
  await expect(button).toHaveCSS('border-style', 'dashed')
  await expect(button).toHaveCSS('opacity', '1')

  const contrast = await labelContrast(button)
  expect(contrast).toBeGreaterThanOrEqual(4.5)

  await button.evaluate((element) => {
    ;(element as HTMLElement).click()
    element.focus()
  })

  await expect(button).not.toBeFocused()
  await expect(page.getByTestId('button-skin-press-count')).toHaveText('presses:0')
})

test('soft bar fills its row and keeps a regular label and hairline border', async ({
  page,
}) => {
  const surface = page.getByTestId('stroke-surface')
  const bar = page.getByRole('button', { name: 'Explore all' })
  await expect(bar).toHaveCSS(
    'width',
    await surface.evaluate((el) => getComputedStyle(el).width)
  )
  await expect(bar).toHaveCSS('border-top-width', '1px')
  await expect(bar).toHaveCSS('border-top-style', 'solid')
  await expect(bar.getByText('Explore all')).toHaveCSS('font-weight', '400')
  const pageFill = await surface.evaluate((el) => getComputedStyle(el).backgroundColor)
  await expect(bar).not.toHaveCSS('background-color', pageFill)
  await expect(bar).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await bar.click()
  await expect(page.getByTestId('button-skin-press-count')).toHaveText('presses:1')
})

for (const theme of ['light', 'dark'] as const) {
  test(`disabled control borders have 3:1 contrast on the ${theme} surface`, async ({
    page,
  }) => {
    if (theme === 'dark')
      await setupPage(page, { name: 'ButtonSkin', type: 'useCase', theme })
    const surface = page.getByTestId('stroke-surface')
    const background = await surface.evaluate(
      (el) => getComputedStyle(el).backgroundColor
    )
    const controls = [
      surface.getByRole('button', { name: 'Unavailable' }),
      surface.getByRole('button', { name: 'Checkout' }),
      surface.getByRole('checkbox'),
      surface.getByRole('textbox'),
      surface.getByRole('radio'),
      surface.getByTestId('stroke-list-item'),
      surface.getByLabel('Region'),
      surface.getByRole('slider'),
      surface.getByLabel('Pin'),
      surface.getByRole('switch', { name: 'Updates' }),
      surface.getByRole('tab', { name: 'Upcoming' }),
      surface.getByTestId('stroke-panel'),
    ]
    const luminance = (css: string) => {
      const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(css)
      if (!channels) throw Error(`Expected an opaque sRGB color, received ${css}`)
      const [r, g, b] = channels.slice(1).map((channel) => {
        const c = Number(channel) / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ground = luminance(background)
    for (const control of controls) {
      await expect(control).toBeVisible()
      await expect(control).toHaveCSS('opacity', '1')
      const [color, width] = await control.evaluate((el) => {
        const { borderTopColor, borderTopWidth } = getComputedStyle(el)
        return [borderTopColor, borderTopWidth]
      })
      expect(parseFloat(width)).toBeGreaterThan(0)
      const stroke = luminance(color)
      expect(
        (Math.max(stroke, ground) + 0.05) / (Math.min(stroke, ground) + 0.05),
        control.toString()
      ).toBeGreaterThanOrEqual(3)
    }
    const checkout = surface.getByRole('button', { name: 'Checkout' })
    await expect(checkout).toHaveCSS('outline-width', '1px')
    await expect(checkout).toHaveCSS('outline-style', 'solid')
    await expect(checkout).toHaveCSS(
      'outline-color',
      await checkout.evaluate((el) => getComputedStyle(el).borderTopColor)
    )
    const enabled = surface.getByText('Explore all')
    const disabled = surface.getByText('Unavailable')
    await expect(surface.getByRole('button', { name: 'Unavailable' })).not.toHaveCSS(
      'background-color',
      await surface
        .getByRole('button', { name: 'Explore all' })
        .evaluate((el) => getComputedStyle(el).backgroundColor)
    )
    await expect(disabled).not.toHaveCSS(
      'color',
      await enabled.evaluate((el) => getComputedStyle(el).color)
    )
    await expect(surface.getByText('Upcoming')).not.toHaveCSS(
      'color',
      await surface.getByText('Current').evaluate((el) => getComputedStyle(el).color)
    )
    await expect(surface.getByText('Details')).toHaveCSS(
      'color',
      await surface.getByText('Upcoming').evaluate((el) => getComputedStyle(el).color)
    )
    await expect(surface.getByLabel('Region').getByText('North')).toHaveCSS(
      'color',
      await surface.getByText('Upcoming').evaluate((el) => getComputedStyle(el).color)
    )
  })
}

test('nested button is a non-interactive presentation part', async ({ page }) => {
  const outer = page.getByTestId('button-skin-nested-outer')
  const inner = page.getByTestId('button-skin-nested-inner')

  // outer stays a real control
  expect(await outer.evaluate((element) => element.tagName)).toBe('BUTTON')
  await expect(outer).toHaveAttribute('role', 'button')

  // inner is presentational: a span, no button role, and not a tab stop
  expect(await inner.evaluate((element) => element.tagName)).toBe('SPAN')
  await expect(inner).not.toHaveAttribute('role', 'button')
  const innerTabIndex = await inner.getAttribute('tabindex')
  expect(innerTabIndex === null || innerTabIndex === '-1').toBe(true)

  // keyboard: tab order skips the inner presentation element
  await page.getByTestId('button-skin-nested-before').focus()
  await page.keyboard.press('Tab')
  expect(
    await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  ).toBe('button-skin-nested-outer')
  await page.keyboard.press('Tab')
  expect(
    await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  ).toBe('button-skin-nested-after')

  // clicking the inner element does not fire its own (stripped) handler and
  // does not register as a second control - activation goes to the one button
  await inner.click()
  await expect(page.getByTestId('button-skin-nested-inner-presses')).toHaveText('inner:0')
  await expect(page.getByTestId('button-skin-nested-outer-presses')).toHaveText('outer:1')

  // outer still activates via keyboard (it remains a real control)
  await outer.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('button-skin-nested-outer-presses')).toHaveText('outer:2')
})

test('plumbs leading and trailing icons around wrapped text', async ({ page }) => {
  const leading = page.getByTestId('button-skin-leading')
  const trailing = page.getByTestId('button-skin-trailing')

  const leadingOrder = await leading.evaluate((element) => {
    return Array.from(element.children).map((child) => {
      return child.getAttribute('data-testid') ?? child.textContent
    })
  })
  const trailingOrder = await trailing.evaluate((element) => {
    return Array.from(element.children).map((child) => {
      return child.getAttribute('data-testid') ?? child.textContent
    })
  })

  expect(leadingOrder).toEqual(['button-skin-leading-icon', 'Leading icon'])
  expect(trailingOrder).toEqual(['Trailing icon', 'button-skin-trailing-icon'])
  // md text is the `sm` font key (14px); the icon is that on the 4px grid
  await expect(page.getByTestId('button-skin-leading-icon')).toHaveCSS('width', '16px')
  await expect(page.getByText('Wrapped string text')).toHaveCSS('font-size', '14px')
  await expect(page.getByTestId('button-skin-explicit-text')).toHaveText(
    'Explicit text part'
  )
})

test('applies circular and explicit named sizes from the copied skin', async ({
  page,
}) => {
  const circular = page.getByTestId('button-skin-circular')
  const wide = page.getByTestId('button-skin-wide')

  // lg: 24px line + 8px padding each side + 1px border; circular pins a square
  await expect(circular).toHaveCSS('height', '42px')
  await expect(circular).toHaveCSS('width', '42px')
  await expect(page.getByTestId('button-skin-circle-icon')).toHaveCSS('width', '16px')
  await expect(wide).toHaveCSS('height', '42px')
  await expect(wide).toHaveCSS('min-width', '180px')
})

test('the public button variants render their appearance on web', async ({ page }) => {
  const button = (name: string) => page.getByTestId('variant-' + name)
  const background = (name: string) =>
    button(name).evaluate((node) => getComputedStyle(node).backgroundColor)
  const filled = await background('filled')
  const clear = 'rgba(0, 0, 0, 0)'
  expect(filled).not.toBe(clear)
  expect(await background('destructive')).toBe(await background('red'))
  expect(await background('destructive')).not.toBe(filled)
  expect(await labelContrast(button('destructive'))).toBeGreaterThanOrEqual(4.5)
  expect(await background('tinted')).not.toBe(filled)
  expect(await background('tinted')).not.toBe(clear)
  for (const name of ['plain', 'text', 'bordered']) {
    expect(await background(name)).toBe(clear)
  }
  await expect(button('bordered')).not.toHaveCSS('border-top-color', clear)
  await expect(button('glass')).toHaveCSS('backdrop-filter', 'blur(12px)')
  expect(await background('glass')).toBe(await background('tinted'))
})
