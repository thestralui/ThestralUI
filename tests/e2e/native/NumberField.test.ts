import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { checkAndroidKeyboard, useSoftwareKeyboard } from './utils/keyboard'

describe('NumberField and CurrencyField', () => {
  useSoftwareKeyboard()

  it('changes sign with the decimal keyboard open and submits localized text', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NumberFieldCase' },
    })
    const mass = element(by.id('number-mass'))
    await waitFor(mass).toBeVisible().withTimeout(180000)
    await withSync(() => mass.tap())
    await withSync(() => mass.typeText('12'))
    await waitFor(mass).toHaveText('12').withTimeout(5000)
    checkAndroidKeyboard(true)
    await withSync(() => element(by.id('number-mass-sign')).tap())
    await waitFor(mass).toHaveText('-12').withTimeout(5000)
    await expect(mass).toBeFocused()
    await mass.replaceText('-12,50')
    const amount = element(by.id('number-amount'))
    await withSync(() => amount.tap())
    await waitFor(amount).toHaveText('123456.70').withTimeout(5000)
    await amount.replaceText('0087.20')
    await withSync(() => element(by.id('number-submit')).tap())
    await waitFor(element(by.id('number-result')))
      .toHaveText('-12.50 kg · INR 87.20')
      .withTimeout(5000)
  })
})
