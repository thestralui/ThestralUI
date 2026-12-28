import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

it('the first theme change keeps the native input, focus and draft', async () => {
  await safeLaunchApp({
    newInstance: true,
    launchArgs: { directUseCase: 'FirstThemeChangeCase' },
  })
  const input = element(by.id('first-theme-input'))
  const themeName = element(by.id('first-theme-name'))
  const identity = element(by.id('first-theme-identity'))
  await waitFor(input).toBeVisible().withTimeout(180000)
  await waitFor(identity).toHaveText('original').withTimeout(10000)
  await expect(themeName).not.toHaveText('dark_red')
  await withSync(() => input.tap())
  await expect(input).toBeFocused()

  await withSync(() => input.typeText('x'))
  await waitFor(themeName).toHaveText('dark_red').withTimeout(10000)
  await expect(identity).toHaveText('original')
  await expect(input).toBeFocused()
  await expect(input).toHaveText('x')
})
