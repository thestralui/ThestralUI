import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

async function open(page: Page, mode: string) {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const mode = new URLSearchParams(location.search).get('mode')
      if (mode !== 'edge') {
        document.documentElement.dir = 'rtl'
      }
    })
  })
  await setupPage(page, {
    name: 'OverlayLayoutCase',
    type: 'useCase',
    searchParams: { mode },
  })
}

test('a menubar inherits HTML direction for both layout and arrow keys', async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.dir = 'rtl'
    })
  })
  await setupPage(page, { name: 'MenuTriggerGroupCase', type: 'useCase' })
  const bar = page.getByTestId('group-primary')
  const file = bar.getByRole('menuitem', { name: 'File' })
  const edit = bar.getByRole('menuitem', { name: 'Edit' })
  await expect(bar).toHaveCSS('direction', 'rtl')
  expect((await file.boundingBox())!.x).toBeGreaterThan((await edit.boundingBox())!.x)
  await file.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(edit).toBeFocused()
})

test('an inherited RTL menubar contains its trigger and separates adjacent actions', async ({
  page,
}) => {
  await open(page, 'menu')
  const bar = page.getByTestId('bar')
  await expect(bar).toHaveCSS('direction', 'rtl')
  const parent = (await bar.boundingBox())!
  const command = (await page.getByTestId('command').boundingBox())!
  expect(command.x).toBeGreaterThanOrEqual(parent.x - 0.5)
  expect(command.x + command.width).toBeLessThanOrEqual(parent.x + parent.width + 0.5)
  const first = (await page.getByTestId('first').boundingBox())!
  const next = (await page.getByTestId('next').boundingBox())!
  expect(first.height).toBeGreaterThanOrEqual(24)
  expect(next.y).toBeGreaterThanOrEqual(first.y + 24)
  expect(next.height).toBeGreaterThanOrEqual(24)
})

test('Select keeps RTL end adornments, symmetric multiple insets and a compact native field', async ({
  page,
}) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) warnings.push(message.text())
  })
  await open(page, 'select')
  await expect(page.getByTestId('viewport')).toBeVisible()
  await expect(page.getByTestId('viewport')).not.toHaveAttribute('size')
  await expect(page.getByTestId('large-select')).toHaveAccessibleName(
    'Notification preferences'
  )
  for (const id of ['multiple', 'trigger', 'viewport']) {
    await expect(page.getByTestId(id)).toHaveAccessibleName('Save')
  }
  expect(warnings.join(' ')).not.toMatch(/aria-label|accessible name|needs a label/i)
  for (const [id, icon] of [
    ['trigger', 'chevron'],
    ['option', 'check'],
  ]) {
    const row = (await page.getByTestId(id).boundingBox())!
    const mark = (await page.getByTestId(icon).boundingBox())!
    expect(mark.x - row.x).toBeGreaterThanOrEqual(0)
    expect(mark.x - row.x).toBeLessThanOrEqual(20)
  }
  const padding = await page.getByTestId('multiple').evaluate((el) => {
    const style = getComputedStyle(el)
    return [style.paddingLeft, style.paddingRight]
  })
  expect(padding[0]).toEqual(padding[1])
  expect(
    (await page.getByTestId('large-select').boundingBox())!.width
  ).toBeLessThanOrEqual(80)
})

for (const mode of ['edge', 'lazy']) {
  test(`keeps the ${mode} overlay and its actions on screen`, async ({ page }) => {
    await open(page, mode)
    const content = page.getByTestId('surface')
    await expect(content).toBeVisible()
    await expect
      .poll(() =>
        content.evaluate((element) => {
          const bounds = element.getBoundingClientRect()
          return Math.min(
            bounds.left,
            bounds.top,
            innerWidth - bounds.right,
            innerHeight - bounds.bottom
          )
        })
      )
      .toBeGreaterThanOrEqual(-0.5)
    if (mode === 'lazy') {
      await expect(page.getByRole('button', { name: 'Close' })).toBeInViewport({
        ratio: 1,
      })
      // Late content can grow wider than twice the distance to the viewport edge.
      await content.evaluate((node) => {
        node.style.minWidth = '160px'
      })
      await expect(content).toBeInViewport({ ratio: 1 })
    }
  })
}

test('alert labels consume native-only text props before browser style validation', async ({
  page,
}) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) warnings.push(message.text())
  })
  await open(page, 'alert')
  const alert = page.getByRole('alertdialog')
  await expect(alert).toBeVisible()
  await expect(alert).toHaveAccessibleDescription('Saved')
  await expect(page.getByText('Saved')).not.toHaveAttribute('textAlignVertical')
  expect(warnings.join(' ')).not.toMatch(
    /selectionColor|textAlignVertical|requires a description/
  )
})
