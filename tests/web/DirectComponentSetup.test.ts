import { expect, test } from '@playwright/test'
import { browserCase } from './mountBrowserCase'

declare const directComponent: typeof import('./DirectComponentSetup')
const load = browserCase('./DirectComponentSetup.tsx', 'directComponent')
const rootOnly = browserCase('./DirectComponentRoot.tsx', 'directComponent')

test('styling setup binds a direct UI component before its public entry loads', async ({
  page,
  context,
}) => {
  await load(page)
  await page.evaluate(() => directComponent.show())
  const done = page.getByRole('button', { name: 'Done' })
  await expect(done).toBeFocused()
  await done.click()
  await expect(done).not.toBeAttached()
  expect(await page.evaluate(() => directComponent.hasSharedIdentity())).toBe(true)

  // The source module and host registry must be fresh for the root-only case.
  const isolated = await context.newPage()
  await rootOnly(isolated)
  const error = isolated.waitForEvent('pageerror')
  await isolated.evaluate(() => directComponent.show())
  expect((await error).message).toBe('Use thestralui/styling')
})
