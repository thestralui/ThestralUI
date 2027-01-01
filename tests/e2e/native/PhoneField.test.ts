import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { checkAndroidKeyboard, useSoftwareKeyboard } from './utils/keyboard'

describe('PhoneField', () => {
  useSoftwareKeyboard()

  it('keeps the phone keyboard open through local entry and international replacement', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'PhoneFieldCase' },
    })
    const mobile = element(by.id('phone-mobile'))
    const value = element(by.id('phone-value'))
    await waitFor(mobile).toBeVisible().withTimeout(180000)
    await withSync(() => mobile.tap())
    await withSync(() => mobile.typeText('9876543210'))
    await waitFor(value).toHaveText('+919876543210').withTimeout(5000)
    checkAndroidKeyboard(true)
    await mobile.replaceText('+12025550123')
    await waitFor(value).toHaveText('+12025550123').withTimeout(5000)
    await expect(mobile).toBeFocused()
    const office = element(by.id('phone-backup'))
    await withSync(() => office.tap())
    await office.replaceText('02079460957')
    await withSync(() => element(by.id('phone-submit')).tap())
    await waitFor(element(by.id('phone-result')))
      .toHaveText('+12025550123 · +442079460957')
      .withTimeout(5000)
  })
})
