import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'
declare const host: typeof import('./ResponderHostBrowser')
const load = browserCase('./ResponderHostBrowser.tsx', 'host')
test('a keyboard avoiding host forwards its declared responder callbacks', async ({
  page,
}) => {
  await load(page)
  await page.evaluate(() => host.render())
  await page.locator('#host').click()
  expect(await page.evaluate(() => host.events)).toEqual(['grant', 'release'])
})
