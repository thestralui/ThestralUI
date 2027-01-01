import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const reader: typeof import('./DocumentReaderBrowser')
const load = browserCase('./DocumentReaderBrowser.tsx', 'reader')

test('WebView displays inline HTML and follows fragments with Trusted Types enforced', async ({
  page,
}) => {
  await page.route('https://example.test/schedule', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
  )
  await page.goto('https://example.test/schedule')
  await load(page)
  await page.evaluate(() => reader.show())
  const frame = page.getByTitle('Schedule')
  await expect(frame).toHaveAttribute('sandbox', 'allow-same-origin')
  await expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer')
  if (await page.evaluate(() => 'trustedTypes' in window)) {
    await expect(frame).not.toHaveAttribute('srcdoc')
    await expect(frame).toHaveAttribute('src', /^blob:/)
  }
  const doc = frame.contentFrame()
  await expect(doc.getByRole('heading')).toHaveText('Trains')
  expect(await doc.getByRole('heading').evaluate((heading) => heading.baseURI)).toBe(
    'https://example.test/summer/'
  )
  await doc.getByRole('link', { name: 'Night' }).click()
  const back = page.getByRole('button', { name: 'Back' })
  await expect(back).toBeEnabled()
  await back.click()
  await expect(page.getByRole('button', { name: 'Forward' })).toBeEnabled()
  expect(await page.evaluate(() => reader.violations)).toEqual([])
})
