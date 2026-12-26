import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const rows: typeof import('./RowActionsBrowser')
const load = browserCase('./RowActionsBrowser.tsx', 'rows')
test.beforeEach(async ({ page }) => {
  await load(page)
})

test('listeners and JSX hosts preserve checked row keyboard actions', async ({
  page,
}) => {
  await page.evaluate(() => rows.keys())
  await page.locator('#listen').press('Enter')
  await page.locator('#jsx').press('Space')
  expect(await page.evaluate(() => rows.log)).toEqual(['Enter', 'listen', 'jsx'])
  await page.locator('#jsx-listener').press('Space')
  expect(await page.evaluate(() => rows.log.slice(3))).toEqual([' ', 'jsx-listener'])
})
test('checked rows honor cancellation, shortcuts and repeat', async ({ page }) => {
  await page.evaluate(() => rows.keys())
  await page.locator('#plain').press('Control+Enter')
  await page.locator('#plain').press('Alt+Space')
  await page.locator('#cancel').press('Enter')
  expect(await page.evaluate(() => rows.log)).toEqual([])
  await page.locator('#plain').focus()
  await page.keyboard.down('Space')
  await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  expect(await page.evaluate(() => rows.log)).toEqual(['plain'])
})

test.describe('row semantics', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => rows.semantics())
  })
  test('action hosts retain their implicit link and button semantics', async ({
    page,
  }) => {
    await expect(page.getByRole('link', { name: 'Details' })).toHaveId('anchor')
    await expect(page.getByRole('button', { name: 'Confirm' })).toHaveId('button')
  })
  test('a checked button exposes pressed state', async ({ page }) => {
    await expect(page.getByRole('button', { pressed: true })).toHaveId('choice')
    expect(await page.locator('#choice').getAttribute('aria-checked')).toBeNull()
  })
  test('a read-only value exposes a read-only choice', async ({ page }) => {
    await expect(page.locator('#readonly')).toHaveAttribute('aria-readonly', 'true')
  })
  test('a checkbox has no independently actionable descendants', async ({ page }) => {
    const action = page.getByRole('button', { name: 'Help' })
    await expect(action).toBeVisible()
    expect(await action.evaluate((el) => el.closest('[role="checkbox"]') === null)).toBe(
      true
    )
    await expect(
      page.locator('#accessory').getByRole('checkbox', { checked: true })
    ).toBeVisible()
  })
  test('rendered label references take priority over a generated name', async ({
    page,
  }) => {
    await expect(page.locator('#named')).toHaveAccessibleName('Card details')
  })
})

test.describe('long press ownership', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => rows.hold())
    const box = (await page.locator('#one').boundingBox())!
    await page.mouse.move(box.x + 22, box.y + 10)
    await page.mouse.down()
  })
  test('the held record is the delayed event target', async ({ page }) => {
    await expect.poll(() => page.evaluate(() => rows.log)).toEqual(['one:one'])
    await page.mouse.up()
    expect(await page.evaluate(() => rows.log)).toEqual(['one:one'])
  })
  for (const kind of ['movement', 'replacement', 'recycling']) {
    test(`${kind} cancels a pending hold`, async ({ page }) => {
      if (kind === 'movement') {
        const b = (await page.locator('#one').boundingBox())!
        await page.mouse.move(b.x + 145, b.y + 10)
      } else {
        await page.evaluate(
          (replace) => rows.hold(replace ? 'one' : 'two', replace),
          kind === 'replacement'
        )
      }
      await page.waitForTimeout(250)
      expect(await page.evaluate(() => rows.log)).toEqual([])
      await page.mouse.up()
    })
  }
})

test('an unbroken list label leaves room for the trailing icon', async ({ page }) => {
  await page.evaluate(() => rows.narrow())
  const row = (await page.locator('#narrow').boundingBox())!
  const arrow = (await page.locator('#arrow').boundingBox())!
  expect(row.width).toBe(170)
  expect(arrow.width).toBeGreaterThan(0)
  expect(arrow.x).toBeGreaterThanOrEqual(row.x)
  expect(arrow.x + arrow.width).toBeLessThanOrEqual(row.x + row.width)
})
