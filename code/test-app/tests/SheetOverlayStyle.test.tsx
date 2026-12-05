import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.beforeEach(async ({ page }) => {
  await setupPage(page, {
    name: 'SheetOverlayStyleCase',
    type: 'useCase',
    searchParams: { animationDriver: 'css' },
  })
})

async function overlayStyles(page: import('@playwright/test').Page) {
  return page.getByTestId('sheet-overlay-style-overlay').evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      backgroundColor: style.backgroundColor,
      opacity: Number(style.opacity),
    }
  })
}

test('Sheet.Overlay updates caller props while rendered in the sheet root', async ({
  page,
}) => {
  const trigger = page.getByTestId('sheet-overlay-style-open')
  const opening = await trigger.evaluateHandle((button) => {
    const selector = '[data-testid="sheet-overlay-style-overlay"]'
    const duration = new Promise<number>((resolve) => {
      function onEnd(event: TransitionEvent) {
        if (
          event.propertyName === 'opacity' &&
          event.target instanceof Element &&
          event.target.matches(selector)
        ) {
          document.removeEventListener('transitionend', onEnd)
          resolve(event.elapsedTime * 1000)
        }
      }
      document.addEventListener('transitionend', onEnd)
    })

    const initial = new Promise<{ backgroundColor: string; opacity: number }>(
      (resolve) => {
        let visibleAt: number | undefined
        let last = { backgroundColor: '', opacity: NaN }
        function sample(at: number) {
          if (visibleAt === undefined) {
            const frame = document.querySelector(
              '[data-testid="sheet-overlay-style-frame"]'
            )
            const box = frame?.getBoundingClientRect()
            if (
              frame &&
              box?.width &&
              box.height &&
              getComputedStyle(frame).visibility === 'visible'
            )
              visibleAt = at
          }
          if (visibleAt !== undefined) {
            // Keep the last painted frame inside the deadline, even if the next frame is late.
            if (at - visibleAt > 250) return resolve(last)
            const overlay = document.querySelector(selector)
            const style = overlay && getComputedStyle(overlay)
            last = {
              backgroundColor: style?.backgroundColor ?? '',
              opacity: Number(style?.opacity),
            }
          }
          requestAnimationFrame(sample)
        }
        button.addEventListener('click', () => requestAnimationFrame(sample), {
          capture: true,
          once: true,
        })
      }
    )
    return { initial, duration }
  })

  await trigger.click()
  await expect(page.getByTestId('sheet-overlay-style-frame')).toBeVisible({
    timeout: 5000,
  })
  const [initial, openingDuration] = await opening.evaluate(({ initial, duration }) =>
    Promise.all([initial, duration] as const)
  )
  expect(openingDuration).toBeLessThanOrEqual(250)
  const overlay = page.getByTestId('sheet-overlay-style-overlay')
  await expect(overlay).toHaveCSS('transition-duration', '0.1s')
  await expect(overlay).toHaveCSS('transition-delay', '0s')
  expect(initial.backgroundColor).toBe('rgba(210, 40, 40, 0.35)')
  expect(initial.opacity).toBeCloseTo(0.61, 1)
  await expect(page.getByTestId('sheet-overlay-style-overlay-copy')).toHaveText(
    'initial overlay props'
  )
  await expect(page.getByTestId('sheet-overlay-style-overlay')).toHaveAttribute(
    'data-overlay-state',
    'initial'
  )

  await page.getByTestId('sheet-overlay-style-toggle').click()

  // poll: the css driver transitions background-color, so a fixed wait can
  // sample an intermediate color mid-transition
  await expect
    .poll(async () => (await overlayStyles(page)).backgroundColor, { timeout: 5000 })
    .toBe('rgba(10, 120, 80, 0.35)')
  const updated = await overlayStyles(page)
  expect(updated.opacity).toBeCloseTo(0.61, 1)
  await expect(page.getByTestId('sheet-overlay-style-overlay-copy')).toHaveText(
    'alternate overlay props'
  )
  await expect(page.getByTestId('sheet-overlay-style-overlay')).toHaveAttribute(
    'data-overlay-state',
    'alternate'
  )
})

test('Escape closes modal sheets only by default', async ({ page }) => {
  await page.getByTestId('sheet-escape-modal-open').click()
  await expect(page.getByTestId('sheet-escape-modal-state')).toHaveText('modal-open')
  await expect(page.getByTestId('sheet-escape-modal-frame')).toBeVisible({
    timeout: 5000,
  })
  // The controlled Sheet mirrors its open prop into local state in an effect;
  // wait one frame so its document-level Escape listener is registered.
  await page.waitForTimeout(50)

  await page.keyboard.press('Escape')
  await expect(page.getByTestId('sheet-escape-modal-state')).toHaveText('modal-closed')
  await expect(page.getByTestId('sheet-escape-modal-frame')).toBeHidden()

  await page.getByTestId('sheet-escape-nonmodal-open').click()
  await expect(page.getByTestId('sheet-escape-nonmodal-state')).toHaveText(
    'nonmodal-open'
  )
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('sheet-escape-nonmodal-state')).toHaveText(
    'nonmodal-open'
  )
})

test('Escape closes only the top-most nested modal sheet', async ({ page }) => {
  await page.getByTestId('sheet-escape-nested-parent-open').click()
  await expect(page.getByTestId('sheet-escape-nested-parent-state')).toHaveText(
    'parent-open'
  )
  await expect(page.getByTestId('sheet-escape-nested-parent-frame')).toBeVisible({
    timeout: 5000,
  })

  await page.getByTestId('sheet-escape-nested-child-open').click()
  await expect(page.getByTestId('sheet-escape-nested-child-state')).toHaveText(
    'child-open'
  )
  await expect(page.getByTestId('sheet-escape-nested-child-frame')).toBeVisible({
    timeout: 5000,
  })
  await page.waitForTimeout(50)

  await page.keyboard.press('Escape')
  await expect(page.getByTestId('sheet-escape-nested-child-state')).toHaveText(
    'child-closed'
  )
  await expect(page.getByTestId('sheet-escape-nested-parent-state')).toHaveText(
    'parent-open'
  )
  await expect(page.getByTestId('sheet-escape-nested-child-frame')).toBeHidden()

  await page.keyboard.press('Escape')
  await expect(page.getByTestId('sheet-escape-nested-parent-state')).toHaveText(
    'parent-closed'
  )
})
