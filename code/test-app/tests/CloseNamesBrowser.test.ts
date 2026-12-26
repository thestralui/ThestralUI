import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const closes: typeof import('./CloseNamesBrowser')
const load = browserCase('./CloseNamesBrowser.tsx', 'closes')
test('explicit close labels also replace the localized fallback description', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => closes.render())
  for (const name of ['Exit panel', 'Exit account', 'Remove notice']) {
    const close = page.getByRole('button', { name })
    await expect(close).toBeAttached()
    await expect(close).toHaveAccessibleDescription('')
    expect(await close.getAttribute('title')).toBeNull()
  }
})
