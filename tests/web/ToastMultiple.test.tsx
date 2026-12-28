import { expect, test } from '@playwright/test'
import { pausePageClock, setupPage } from './test-utils'

// single test run with CSS driver (no need to run with all drivers for this test)
test.describe('Toast v2 API', () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page, {
      name: 'ToastMultipleCase',
      type: 'useCase',
      searchParams: { animationDriver: 'css' },
    })
    // remove react-refresh overlay iframe that intercepts pointer events in dev mode
    await page.evaluate(() => {
      document.getElementById('react-refresh-overlay')?.remove()
    })
    await page.waitForSelector('[data-testid="toast-default"]', { timeout: 10000 })
  })

  test('shows default toast when clicking Default button', async ({ page }) => {
    await page.click('[data-testid="toast-default"]')

    // wait for toast to appear
    const toast = await page.waitForSelector('[role="status"]', { timeout: 5000 })
    expect(toast).toBeTruthy()

    // check toast content
    const toastText = await toast.textContent()
    expect(toastText).toContain('This is a default toast')
  })

  test('shows success toast with correct icon', async ({ page }) => {
    await page.click('[data-testid="toast-success"]')

    const toast = await page.waitForSelector('[data-type="success"]', { timeout: 5000 })
    expect(toast).toBeTruthy()

    const toastText = await toast.textContent()
    expect(toastText).toContain('Operation completed successfully')
  })

  test('shows error toast', async ({ page }) => {
    await page.click('[data-testid="toast-error"]')

    const toast = await page.waitForSelector('[data-type="error"]', { timeout: 5000 })
    expect(toast).toBeTruthy()
  })

  test('shows warning toast', async ({ page }) => {
    await page.click('[data-testid="toast-warning"]')

    const toast = await page.waitForSelector('[data-type="warning"]', { timeout: 5000 })
    expect(toast).toBeTruthy()
  })

  test('shows info toast', async ({ page }) => {
    await page.click('[data-testid="toast-info"]')

    const toast = await page.waitForSelector('[data-type="info"]', { timeout: 5000 })
    expect(toast).toBeTruthy()
  })

  test('shows loading toast', async ({ page }) => {
    await page.click('[data-testid="toast-loading"]')

    const toast = await page.waitForSelector('[data-type="loading"]', { timeout: 5000 })
    expect(toast).toBeTruthy()
  })

  test('shows toast with description', async ({ page }) => {
    await page.click('[data-testid="toast-with-desc"]')

    const toast = await page.waitForSelector('[role="status"]', { timeout: 5000 })
    expect(toast).toBeTruthy()

    const toastText = await toast.textContent()
    expect(toastText).toContain('File uploaded')
    expect(toastText).toContain('Your file has been uploaded to the cloud')
  })

  test('shows multiple toasts stacked', async ({ page }) => {
    await page.click('[data-testid="toast-multiple"]')

    // wait for all 4 toasts to appear (they have staggered delays)
    await page.waitForTimeout(1000)

    const toasts = await page.$$(':is([role="status"], [role="alert"])')
    expect(toasts.length).toBeGreaterThanOrEqual(4)

    // check front toast has data-front="true"
    const frontToast = await page.$('[data-front="true"]')
    expect(frontToast).toBeTruthy()
  })

  test('dismiss all toasts', async ({ page }) => {
    // Drive the four staggered additions before measuring the dismiss click.
    await pausePageClock(page)
    const toastSelector = ':is([role="status"], [role="alert"])'
    const toasts = page.locator(toastSelector)
    await page.click('[data-testid="toast-multiple"]')
    await page.clock.runFor(1000)
    expect(await toasts.count()).toBe(4)

    await page.clock.resume()
    const dismiss = page.getByTestId('toast-dismiss-all')
    const observation = await dismiss.evaluateHandle(
      (button, selector) => ({
        remaining: new Promise<number>((resolve) => {
          button.addEventListener(
            'click',
            () =>
              setTimeout(() => resolve(document.querySelectorAll(selector).length), 500),
            { capture: true, once: true }
          )
        }),
      }),
      toastSelector
    )
    await dismiss.click()
    await expect(page.locator('[data-removed="true"]')).toHaveCount(4, { timeout: 500 })
    expect(await observation.evaluate(({ remaining }) => remaining)).toBe(0)
  })

  test('toast with action button', async ({ page }) => {
    await page.click('[data-testid="toast-action"]')

    const toast = await page.waitForSelector('[role="status"]', { timeout: 5000 })
    expect(toast).toBeTruthy()

    // look for action button
    const actionButton = await toast.$('button')
    expect(actionButton).toBeTruthy()
  })

  test('promise toast transitions from loading to success', async ({ page }) => {
    await page.click('[data-testid="toast-promise-success"]')

    // should show loading first
    const loadingToast = await page.waitForSelector('[data-type="loading"]', {
      timeout: 5000,
    })
    expect(loadingToast).toBeTruthy()

    // wait for promise to resolve (2s + some buffer)
    await page.waitForTimeout(2500)

    // should show success
    const successToast = await page.$('[data-type="success"]')
    expect(successToast).toBeTruthy()
  })

  test('promise toast transitions from loading to error', async ({ page }) => {
    await page.click('[data-testid="toast-promise-error"]')

    // should show loading first
    const loadingToast = await page.waitForSelector('[data-type="loading"]', {
      timeout: 5000,
    })
    expect(loadingToast).toBeTruthy()

    // wait for promise to reject (2s + some buffer)
    await page.waitForTimeout(2500)

    // should show error
    const errorToast = await page.$('[data-type="error"]')
    expect(errorToast).toBeTruthy()
  })

  test('toast can be updated with same id', async ({ page }) => {
    await page.click('[data-testid="toast-update"]')

    // should show loading first
    const loadingToast = await page.waitForSelector('[data-type="loading"]', {
      timeout: 5000,
    })
    expect(loadingToast).toBeTruthy()

    // wait for update (2s + some buffer)
    await page.waitForTimeout(2500)

    // should show success
    const successToast = await page.$('[data-type="success"]')
    expect(successToast).toBeTruthy()
  })
})
