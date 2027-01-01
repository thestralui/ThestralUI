import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { checkAndroidKeyboard, useSoftwareKeyboard } from './utils/keyboard'

describe('Input adornments', () => {
  useSoftwareKeyboard()

  it('shows and hides a password without losing the keyboard or submitting', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'InputAdornmentsCase' },
    })
    const password = element(by.id('adorn-password'))
    await waitFor(password).toBeVisible().withTimeout(180000)
    await withSync(() => password.tap())
    await withSync(() => password.typeText('trail'))
    await withSync(() => element(by.label('Show password')).tap())
    await waitFor(password).toHaveText('trail').withTimeout(5000)
    await expect(password).toBeFocused()
    checkAndroidKeyboard(true)
    await withSync(() => element(by.label('Hide password')).tap())
    await expect(password).toBeFocused()
    await expect(element(by.id('adorn-result'))).toHaveText('No changes saved')
    const distance = element(by.id('adorn-distance'))
    await withSync(() => distance.tap())
    await withSync(() => element(by.label('Clear')).tap())
    await waitFor(distance).toHaveText('').withTimeout(5000)
    await expect(element(by.id('adorn-rtl'))).toHaveText('٣٠')
  })
})
