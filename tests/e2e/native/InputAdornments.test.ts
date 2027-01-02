import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, safeLaunchApp, withSync } from './utils/detox'
import { backspace, checkAction, checkKeyboard, paste, reveal } from './utils/editor'
import { useSoftwareKeyboard } from './utils/keyboard'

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
    await checkKeyboard('password', 'next')
    await withSync(() => password.typeText('trails'))
    await backspace('adorn-password')
    await withSync(() => element(by.id('adorn-password-action')).tap())
    await waitFor(password).toHaveText('trail').withTimeout(5000)
    await expect(password).toBeFocused()
    await checkKeyboard('text', 'next')
    await expect(element(by.label('Hide password')).atIndex(0)).toBeVisible()
    await withSync(() => element(by.id('adorn-password-action')).tap())
    await expect(password).toBeFocused()
    await expect(element(by.id('adorn-result'))).toHaveText('No changes saved')
    if (device.getPlatform() === 'android') {
      // tapReturnKey sends hardware Enter, which ReactEditText uses to hide the IME.
      // Tap the emulator keyboard's Next key just above the navigation bar.
      const bar =
        /type=(?:ITYPE_NAVIGATION_BAR|navigationBars) frame=\[0,(\d+)\]\[(\d+),/.exec(
          runAdb('shell', 'dumpsys', 'window')
        )
      if (!bar) throw Error('Cannot locate the Android navigation bar')
      const inset = Math.round(Number(bar[2]) / 12)
      runAdb(
        'shell',
        'input',
        'tap',
        String(Number(bar[2]) - inset),
        String(Number(bar[1]) - inset)
      )
    } else await withSync(() => password.tapReturnKey())
    await waitFor(distance).toBeFocused().withTimeout(5000)
    await checkKeyboard('decimal')
    await withSync(() => element(by.id('adorn-distance-action')).tap())
    await waitFor(distance).toHaveText('').withTimeout(5000)
    await expect(distance).toBeFocused()
    await paste('adorn-distance', '012')
    await reveal('adorn-save')
    await withSync(() => element(by.id('adorn-save')).tap())
    await waitFor(element(by.id('adorn-result')))
      .toHaveText('012 km · 30 min')
      .withTimeout(5000)
    await withSync(() => element(by.id('adorn-result')).tap())
    await expect(element(by.id('adorn-rtl'))).toHaveText('٣٠')
    await reveal('adorn-disabled')
    const disabled = await element(by.id('adorn-disabled')).getAttributes()
    if (!('enabled' in disabled) || disabled.enabled)
      throw Error('Disabled editor is editable')
    await reveal('adorn-verified')
    const locked = element(by.id('adorn-verified'))
    await withSync(() => locked.tap())
    await paste('adorn-verified', '0087')
    await waitFor(element(by.id('adorn-refused')))
      .toHaveText('Permit is locked.')
      .withTimeout(5000)
    await expect(locked).toHaveText('008')
  })
})
