import { expect, test, type Locator, type Page } from '@playwright/test'
import { mountCase } from './mount-case'

async function setScale(page: Page, property: 'fontSize' | 'zoom', enlarged: boolean) {
  await page.locator('html').evaluate(
    (el, { property, enlarged }) => {
      el.style[property] = enlarged ? (property === 'zoom' ? '3.571' : '357.1%') : ''
    },
    { property, enlarged }
  )
}

async function isBelow(first: Locator, next: Locator) {
  const a = await first.boundingBox()
  const b = await next.boundingBox()
  return a !== null && b !== null && b.y >= a.y + a.height - 1
}

async function expectTextFits(label: Locator, frame: Locator, multiline?: boolean) {
  await expect(label).toBeVisible()
  // Sample the container and every line in one layout pass, including moving toasts.
  const { bounds, visibleLabel, lines, viewport } = await frame.evaluate(
    (container, el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return {
        bounds: container.getBoundingClientRect().toJSON(),
        visibleLabel: el.getBoundingClientRect().toJSON(),
        lines: Array.from(range.getClientRects(), (rect) => rect.toJSON()),
        viewport: innerWidth,
      }
    },
    await label.elementHandle()
  )
  expect(bounds.x).toBeGreaterThanOrEqual(-1)
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport + 1)
  expect(lines.length).toBeGreaterThan(0)
  if (multiline)
    expect(new Set(lines.map((r) => Math.round(r.y))).size).toBeGreaterThan(1)
  if (multiline === false) expect(new Set(lines.map((r) => Math.round(r.y))).size).toBe(1)
  for (const line of lines) {
    expect(line.x).toBeGreaterThanOrEqual(Math.max(visibleLabel.x, bounds.x) - 1)
    expect(line.x + line.width).toBeLessThanOrEqual(
      Math.min(visibleLabel.x + visibleLabel.width, bounds.x + bounds.width) + 1
    )
    expect(line.y).toBeGreaterThanOrEqual(bounds.y - 1)
    expect(line.y + line.height).toBeLessThanOrEqual(bounds.y + bounds.height + 1)
  }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await mountCase(page, 'TrailingActionsCase')
  // Exercise a rem-based app theme, including labels created internally by the skin.
  await page.addStyleTag({
    content: 'span { font-size: 1rem !important; line-height: 1.25 !important }',
  })
})

for (const mode of ['fontSize', 'zoom'] as const) {
  test(`list and card actions reflow on live AX5 ${mode} and return to a row`, async ({
    page,
  }) => {
    const trip = page.getByTestId('trip')
    const title = trip.getByText('Review the trip plan with your team')
    const subtitle = trip.getByText('See every place on the map')
    const edit = trip.getByRole('button', { name: 'Edit' })
    const footer = page.getByTestId('footer')
    const header = page.getByTestId('header')
    const review = header.getByRole('button', { name: 'Review' })
    const draft = footer.getByRole('button', { name: 'Keep draft' })
    const send = footer.getByRole('button', { name: 'Send plan' })
    await expect(trip).toBeVisible()
    await expect.poll(() => isBelow(subtitle, edit)).toBe(false)
    await expect.poll(() => isBelow(draft, send)).toBe(false)
    if (mode === 'zoom') await page.setViewportSize({ width: 720, height: 900 })
    await setScale(page, mode, true)
    await expect.poll(() => isBelow(subtitle, edit)).toBe(true)
    await expect.poll(() => isBelow(draft, send)).toBe(true)
    await expectTextFits(title, trip, true)
    await expectTextFits(subtitle, trip)
    await expectTextFits(
      header.getByText('Review the trip plan with your team'),
      header,
      true
    )
    await expect
      .poll(() =>
        isBelow(header.getByText('Review the trip plan with your team'), review)
      )
      .toBe(true)
    for (const button of [edit, review, draft, send]) {
      await expectTextFits(button.locator('span'), button)
    }
    await review.click()
    await expect(page.getByTestId('result')).toHaveText('Reviewed')
    const composed = page.getByTestId('composed')
    await expectTextFits(
      composed.getByText('Read the trip plan with the group'),
      composed,
      true
    )
    await edit.click()
    await expect(page.getByTestId('result')).toHaveText('Edited')
    await send.click()
    await expect(page.getByTestId('result')).toHaveText('Sent')
    await setScale(page, mode, false)
    await expect.poll(() => isBelow(subtitle, edit)).toBe(false)
    await expect.poll(() => isBelow(draft, send)).toBe(false)
  })
}

test('a media query updates an existing row when the root rem changes on resize', async ({
  page,
}) => {
  const trip = page.getByTestId('trip')
  const subtitle = trip.getByText('See every place on the map')
  const edit = trip.getByRole('button', { name: 'Edit' })
  await page.addStyleTag({
    content: '@media (min-width: 400px) { html { font-size: 357.1% } }',
  })
  await expect(trip).toBeVisible()
  await expect(trip).toHaveCSS('flex-direction', 'row')
  await edit.focus()
  await page.setViewportSize({ width: 420, height: 800 })
  await expect(trip).toHaveCSS('flex-direction', 'column')
  await expect.poll(() => isBelow(subtitle, edit)).toBe(true)
  await expect(edit).toBeFocused()
  await page.setViewportSize({ width: 320, height: 800 })
  await expect(trip).toHaveCSS('flex-direction', 'row')
  await expect.poll(() => isBelow(subtitle, edit)).toBe(false)
  await expect(edit).toBeFocused()
})

test('horizontal tabs and a custom select retain their labels, selection and keyboard order through AX5', async ({
  page,
}) => {
  const tabs = page.getByRole('tablist')
  const first = tabs.getByRole('tab', { name: 'Trip plan' })
  const saved = tabs.getByRole('tab', { name: 'Saved' })
  const nearby = tabs.getByRole('tab', { name: 'Nearby' })
  const trigger = page.getByRole('combobox')
  const value = page.getByTestId('value')
  const label = 'The bay and the hills near the old port'
  for (const enlarged of [false, true, false]) {
    await setScale(page, 'fontSize', enlarged)
    await expect.poll(() => isBelow(first, nearby)).toBe(enlarged)
    await expect(tabs).toHaveAttribute('aria-orientation', 'horizontal')
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(saved).toBeFocused()
    await expect(saved).toHaveAttribute('aria-selected', 'true')
    for (const tab of [first, saved, nearby]) {
      await expectTextFits(tab.locator('span').first(), tab)
    }
    await expect(value).toHaveText(label)
    if (enlarged) await expectTextFits(value, trigger, true)
    const chevron = page.getByTestId('chevron')
    await expect(chevron).toBeVisible()
    await expectTextFits(chevron, trigger)
    await trigger.click()
    const option = page.getByRole('option', { name: label })
    await expect(option).toHaveAttribute('aria-selected', 'true')
    const optionLabel = option.getByText(label)
    if (enlarged) {
      await expectTextFits(optionLabel, option, true)
    } else {
      await expect(optionLabel).toHaveCSS('white-space', 'nowrap')
    }
    const indicator = option.getByTestId('selected')
    await expect(indicator).toBeVisible()
    await expectTextFits(indicator, option)
    await page.getByRole('option', { name: 'The lake' }).click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(value).toHaveText('The lake')
    await trigger.click()
    await option.click()
    await expect(value).toHaveText(label)
  }
})

test('the menubar wraps triggers at AX5 and keeps its arrow key order', async ({
  page,
}) => {
  const group = page.getByRole('menubar')
  const edit = group.getByText('Edit plan')
  const map = group.getByText('View map')
  const trigger = group.locator('[tabindex]').first()
  await trigger.focus()
  for (const enlarged of [false, true, false]) {
    await setScale(page, 'fontSize', enlarged)
    await expect.poll(() => isBelow(edit, map)).toBe(enlarged)
    await expect(trigger).toBeFocused()
  }
  await page.keyboard.press('ArrowRight')
  await expect(group.locator('[tabindex]').last()).toBeFocused()
})

test('horizontal toggles fit their AX5 labels and retain selection when text size changes', async ({
  page,
}) => {
  const group = page.getByTestId('toggles')
  const bus = group.getByRole('button', { name: 'Bus routes' })
  const bike = group.getByRole('button', { name: 'Bike paths' })
  await setScale(page, 'fontSize', true)
  await expect.poll(() => isBelow(bus, bike)).toBe(true)
  for (const item of [bus, bike]) await expectTextFits(item.locator('span'), item)
  await bike.click()
  await expect(bike).toHaveAttribute('aria-pressed', 'true')
  await setScale(page, 'fontSize', false)
  await expect.poll(() => isBelow(bus, bike)).toBe(false)
  await expect(bike).toHaveAttribute('aria-pressed', 'true')
})

for (const placement of ['default', 'center']) {
  test(`toast actions fit at AX5 and respond after scale changes in the ${placement} viewport`, async ({
    page,
  }) => {
    if (placement === 'center')
      await page.getByRole('button', { name: 'Center notifications' }).click()
    const show = page.getByRole('button', { name: 'Show toast' })
    const keep = page.getByRole('button', { name: 'Keep my draft' })
    const share = page.getByRole('button', { name: 'Send the trip plan' })
    const close = page.getByRole('button', { name: 'Close toast' })
    async function singleLineWidths() {
      const widths = []
      for (const button of [keep, share]) {
        await expectTextFits(button.locator('span'), button, false)
        widths.push(await button.evaluate((el) => el.clientWidth))
      }
      return widths
    }

    await show.click()
    await expect(keep).toBeVisible()
    await expect(share).toBeVisible()
    // A narrow card should wrap whole buttons before breaking either label.
    const widths = await singleLineWidths()
    await page.setViewportSize({ width: 280, height: 800 })
    await expect.poll(() => isBelow(keep, share)).toBe(true)
    expect(await singleLineWidths()).toEqual(widths)
    await page.setViewportSize({ width: 420, height: 800 })
    await expect.poll(() => isBelow(keep, share)).toBe(false)
    expect(await singleLineWidths()).toEqual(widths)

    await page.setViewportSize({ width: 320, height: 800 })
    await page.locator('html').evaluate((el) => (el.style.fontSize = '125%'))
    await expect.poll(() => isBelow(keep, share)).toBe(true)
    await singleLineWidths()
    await setScale(page, 'fontSize', true)
    await expect.poll(() => isBelow(keep, share)).toBe(true)
    await expect.poll(() => isBelow(close, keep)).toBe(true)
    const card = page.getByRole('status').filter({ has: keep })
    await expectTextFits(page.getByText('Trip saved'), card)
    const contentWidth = await card.evaluate((el) => {
      const { paddingLeft, paddingRight } = getComputedStyle(el)
      return el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
    })
    for (const button of [keep, share]) {
      await expect(button).toHaveCSS('width', `${contentWidth}px`)
      await expectTextFits(button.locator('span'), button)
    }
    await keep.click()
    await expect(page.getByTestId('result')).toHaveText('Kept')
    await expect(keep).toBeHidden()
    await show.click()
    await expect.poll(() => isBelow(keep, share)).toBe(true)
    await page.setViewportSize({ width: 420, height: 800 })
    await setScale(page, 'fontSize', false)
    await expect.poll(() => isBelow(keep, share)).toBe(false)
    expect(await singleLineWidths()).toEqual(widths)
    await share.click()
    await expect(page.getByTestId('result')).toHaveText('Shared')
    await expect(share).toBeHidden()

    await page.setViewportSize({ width: 320, height: 800 })
    await show.click()
    await setScale(page, 'fontSize', true)
    await expect.poll(() => isBelow(keep, share)).toBe(true)
    await expect(close).toBeInViewport({ ratio: 1 })
    // A single tall card must scroll as well as an expanded stack.
    await page.setViewportSize({ width: 320, height: 360 })
    await share.click({ trial: true })
    // WebKit can round the trial click's scroll position down by a fraction of a pixel.
    await share.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(share).toBeInViewport({ ratio: 1 })
    await close.click()
    await expect(close).toBeHidden()
  })
}
