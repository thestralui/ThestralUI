import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { checkAction } from './utils/editor'
import { checkAndroidKeyboard, useSoftwareKeyboard } from './utils/keyboard'

describe('Input adornments', () => {
  useSoftwareKeyboard()

  it('shows and hides a password without losing the keyboard or submitting', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'InputAdornmentsCase' },
    })
    const password = element(by.id('adorn-password'))
    const distance = element(by.id('adorn-distance'))
    await waitFor(password).toBeVisible().withTimeout(180000)
    await expect(password).toHaveLabel('Password')
    await expect(distance).toHaveLabel('Distance in kilometres')
    await checkAction('adorn-password-action', 'Show password')
    const clear = await checkAction('adorn-distance-action', 'Clear')
    const editor = await distance.getAttributes()
    if (!('frame' in editor) || clear.y >= editor.frame.y + editor.frame.height) {
      throw Error('Clear wrapped below a short value at the default text size')
    }
    await withSync(() => password.tap())
    await withSync(() => password.typeText('trail'))
    await withSync(() => element(by.id('adorn-password-action')).tap())
    await waitFor(password).toHaveText('trail').withTimeout(5000)
    await expect(password).toBeFocused()
    checkAndroidKeyboard(true)
    await withSync(() => element(by.id('adorn-password-action')).tap())
    await expect(password).toBeFocused()
    await expect(element(by.id('adorn-result'))).toHaveText('No changes saved')
    await withSync(() => distance.tap())
    await withSync(() => element(by.id('adorn-distance-action')).tap())
    await waitFor(distance).toHaveText('').withTimeout(5000)
    await expect(element(by.id('adorn-rtl'))).toHaveText('٣٠')
  })
})
