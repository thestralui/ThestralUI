import { expect, test, type Page } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, { type: 'useCase', name: 'SwipeActionRowCase' })
})

async function drag(page: Page, row: 'drawn' | 'rtl', cancel = false) {
  const body = page.getByTestId(`swipe-${row}-body`)
  await body.scrollIntoViewIfNeeded()
  const rect = await body.boundingBox()
  if (!rect) throw Error('Missing row body')
  const y = rect.y + rect.height / 2
  const from = row === 'drawn' ? 0.75 : 0.25
  await page.mouse.move(rect.x + rect.width * from, y)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * (1 - from), y, { steps: 8 })
  if (cancel) await page.keyboard.press('Escape')
  await page.mouse.up()
}

test('rows inherit the page direction before the first paint', async ({ page }) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.documentElement) return
      document.documentElement.dir = 'rtl'
      const rows = document.querySelectorAll(
        '[data-testid^="swipe-"][data-testid$="-toggle"]'
      )
      if (rows.length !== 3) return
      observer.disconnect()
      for (const toggle of rows) {
        const row = toggle.parentElement!
        const body = row.firstElementChild!
        const trailing = toggle.getBoundingClientRect().x < body.getBoundingClientRect().x
        toggle.setAttribute('data-first-side', trailing ? 'left' : 'right')
      }
    })
    observer.observe(document, { childList: true, subtree: true })
    if (document.documentElement) document.documentElement.dir = 'rtl'
  })
  await page.reload()
  for (const row of ['drawn', 'rtl', 'delete']) {
    await expect(page.getByTestId(`swipe-${row}-toggle`)).toHaveAttribute(
      'data-first-side',
      'left'
    )
  }
})

test('keyboard reveal, Escape and outside clicks leave the row untouched', async ({
  page,
}) => {
  const toggle = page.getByTestId('swipe-drawn-toggle')
  const action = page.getByTestId('swipe-drawn-action')
  const summary = page.getByTestId('swipe-summary')
  await expect(toggle).toHaveAccessibleName(/Show actions for .*Museum tickets/)
  await expect(action).toBeHidden()
  await toggle.press('Enter')
  await expect(toggle).toHaveAccessibleName(/Hide actions for .*Museum tickets/)
  await expect(action).toHaveAccessibleName('Archive')
  await expect(page.getByText('Museum tickets', { exact: true })).toBeInViewport({
    ratio: 1,
  })
  await action.press('Escape')
  await expect(action).toBeHidden()
  await toggle.press('Space')
  await expect(action).toBeVisible()
  await summary.click()
  await expect(action).toBeHidden()
  await expect(summary).toHaveText('Opened 0 · Archived 0 · Saved 0')
  await toggle.press('Enter')
  await action.press('Enter')
  await expect(summary).toHaveText('Opened 0 · Archived 1 · Saved 0')
  await expect(action).toBeHidden()
})

test('large text moves the action below the row instead of covering its label', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  await page.getByTestId('swipe-drawn-toggle').click()
  const action = page.getByTestId('swipe-drawn-action')
  const body = page.getByTestId('swipe-drawn-body')
  await expect(action).toBeVisible()
  await expect
    .poll(async () => {
      const [box, row] = await Promise.all([action.boundingBox(), body.boundingBox()])
      return !!box && !!row && box.y >= row.y + row.height - 1
    })
    .toBe(true)
})

test('a horizontal swipe only reveals and a new tap can still open the row', async ({
  page,
}) => {
  const action = page.getByTestId('swipe-drawn-action')
  const summary = page.getByTestId('swipe-summary')
  await drag(page, 'drawn', true)
  await expect(action).toBeHidden()
  await page.getByTestId('swipe-drawn-open').click()
  await expect(summary).toHaveText('Opened 1 · Archived 0 · Saved 0')
  await drag(page, 'drawn')
  await expect(action).toBeVisible()
  await expect(summary).toHaveText('Opened 1 · Archived 0 · Saved 0')
  await action.click()
  await expect(summary).toHaveText('Opened 1 · Archived 1 · Saved 0')
  await expect(action).toBeHidden()
  await drag(page, 'rtl')
  await page.getByTestId('swipe-rtl-action').click()
  await expect(page.getByTestId('swipe-boarding')).toHaveText('تم الحفظ')
})

test('vertical touch motion yields to scrolling without activating the opener', async ({
  page,
}) => {
  const body = page.getByTestId('swipe-drawn-body')
  await expect(body).toHaveCSS('touch-action', 'pan-y')
  const touch = { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0 }
  await body.dispatchEvent('pointerdown', { ...touch, clientX: 90, clientY: 90 })
  await body.dispatchEvent('pointermove', { ...touch, clientX: 87, clientY: 40 })
  await body.dispatchEvent('pointercancel', touch)
  await expect(page.getByTestId('swipe-drawn-action')).toBeHidden()
  await expect(page.getByTestId('swipe-summary')).toHaveText(
    'Opened 0 · Archived 0 · Saved 0'
  )
})

test('the system fallback offers separate buttons and deletion needs confirmation', async ({
  page,
}) => {
  await page.getByTestId('swipe-fallback-open').click()
  await page.getByTestId('swipe-fallback-save').click()
  await expect(page.getByTestId('swipe-summary')).toHaveText(
    'Opened 1 · Archived 0 · Saved 1'
  )
  for (const choice of ['Cancel', 'Confirm delete']) {
    await page.getByTestId('swipe-delete-toggle').click()
    await page.getByTestId('swipe-delete-action').click()
    await expect(page.getByText('Delete this draft?')).toBeVisible()
    await expect(page.getByText('Draft deleted')).toBeHidden()
    await page.getByRole('button', { name: choice }).click()
  }
  await expect(page.getByText('Draft deleted')).toBeVisible()
})
