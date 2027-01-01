import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, safeLaunchApp, withSync } from './utils/detox'
import { checkAndroidKeyboard, useSoftwareKeyboard } from './utils/keyboard'

describe('CodeInput', () => {
  useSoftwareKeyboard()

  it('keeps one editor focused through completion and correction in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'CodeInputCase' },
    })
    const input = element(by.id('code-drawn'))
    const count = element(by.id('code-completions'))
    await waitFor(input).toBeVisible().withTimeout(180000)
    await withSync(() => input.tap())
    await withSync(() => input.typeText('012345'))
    await waitFor(count).toHaveText('Completed entries: 1').withTimeout(5000)
    await expect(input).toBeFocused()
    checkAndroidKeyboard(true)
    if (device.getPlatform() === 'android') {
      runAdb('shell', 'input', 'keyevent', 'KEYCODE_DEL')
    } else {
      await input.replaceText('01234')
    }
    await waitFor(input).toHaveText('01234').withTimeout(5000)
    await withSync(() => input.typeText('5'))
    await waitFor(count).toHaveText('Completed entries: 2').withTimeout(5000)
    await expect(input).toBeFocused()
    const recovery = element(by.id('code-system'))
    await withSync(() => recovery.tap())
    await recovery.replaceText('ac-٠١ 2b')
    await waitFor(recovery).toHaveText('AC012B').withTimeout(5000)
    await expect(recovery).toBeFocused()
  })
})
