import { expect, test } from '@playwright/test'
import {
  cardWidth,
  componentExamples,
} from '../../apps/harness/src/usecases/nativeComponentNames'
import { setupPage } from './test-utils'

test('component bounds stay inside narrow cards, including 120 px progress tracks', async ({
  page,
}) => {
  await setupPage(page, { name: 'NativeComponentsFit', type: 'useCase' })
  const example = page.locator('[data-test-app-case="NativeComponentsFit"]')
  const progress = example.getByRole('progressbar')
  await expect(progress).toHaveCount(6)
  for (const bar of await progress.all()) await expect(bar).toHaveAccessibleName(/\S/)
  await expect(example.getByRole('list').getByRole('listitem')).toHaveCount(3)
  const tabs = example.getByRole('tab', { selected: true })
  await expect(tabs).toHaveCount(3)
  for (const tab of await tabs.all()) {
    const panel = await tab.getAttribute('aria-controls')
    await expect(
      example.getByRole('tabpanel').and(page.locator(`[id="${panel}"]`))
    ).toBeVisible()
  }
  for (const name of componentExamples) {
    const card = page.getByTestId('container-' + name)
    const control =
      name === 'RadioGroup'
        ? card.getByRole('radio')
        : card.getByTestId('control-' + name)
    await expect(control).toBeAttached()
    const parent = await card.boundingBox()
    const child = await control.boundingBox()
    expect(parent!.width, name).toBe(cardWidth(name))
    expect(child!.x, name).toBeGreaterThanOrEqual(parent!.x - 0.5)
    expect(child!.x + child!.width, name).toBeLessThanOrEqual(
      parent!.x + parent!.width + 0.5
    )
    if (name.includes('Progress')) expect(child!.width, name).toBe(cardWidth(name))
  }
})

test('layout props size and position the public frame inside a 160 px card', async ({
  page,
}) => {
  await setupPage(page, { name: 'NativeComponentsFit', type: 'useCase' })
  const card = page.getByTestId('layout-card')
  const parent = await card.boundingBox()
  expect(parent!.width).toBe(160)
  // Browsers serialize flex-start differently. Compare against a platform
  // element with exactly the requested declaration.
  const start = await page.evaluate(() => {
    const sample = document.body.appendChild(document.createElement('div'))
    sample.style.alignSelf = 'flex-start'
    const value = getComputedStyle(sample).alignSelf
    sample.remove()
    return value
  })
  for (const name of ['Progress', 'ListItem', 'Tabs']) {
    const control = card.getByTestId('layout-' + name)
    const frame = await control.boundingBox()
    expect(frame!.width, name).toBe(128)
    expect(frame!.x - parent!.x, name).toBe(8)
    await expect(control).toHaveCSS('padding-left', '4px')
    await expect(control).toHaveCSS('padding-right', '4px')
    await expect(control).toHaveCSS('flex-shrink', '1')
    await expect(control).toHaveCSS('align-self', start)
    const flex = await card.getByTestId('flex-' + name).boundingBox()
    expect(flex!.width, name).toBe(120)
    expect(flex!.x - parent!.x, name).toBe(40)
  }
  for (const [name, offset, width] of [
    ['before', 0, 60],
    ['label', 60, 40],
    ['after', 100, 60],
  ] as const) {
    const frame = await card.getByTestId('separator-' + name).boundingBox()
    expect(frame!.x - parent!.x, name).toBe(offset)
    expect(frame!.width, name).toBe(width)
  }
})
