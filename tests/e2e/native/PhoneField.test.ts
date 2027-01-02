import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, safeLaunchApp, withSync } from './utils/detox'
import { backspace, checkKeyboard, paste, pressDigit, reveal } from './utils/editor'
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
    const office = element(by.id('phone-backup'))
    const save = element(by.id('phone-submit'))
    await waitFor(mobile).toBeVisible().withTimeout(180000)
    await expect(mobile).toHaveLabel('Mobile number')
    await expect(office).toHaveLabel('Office number')
    await expect(element(by.id('phone-rtl'))).toHaveText('١٠\u200e \u200e٠١٢٣٤٥٦٧')
    await expect(element(by.id('phone-mobile-country'))).toHaveLabel(
      'Mobile country or region'
    )
    const picker = await element(by.id('phone-mobile-country')).getAttributes()
    const editor = await mobile.getAttributes()
    if (
      !('frame' in editor && 'frame' in picker && editor.frame.width > picker.frame.width)
    ) {
      throw Error('The country picker must leave room for a national number')
    }
    await withSync(() => save.tap())
    const required = element(by.text('Please fill out this field.')).atIndex(0)
    await waitFor(required).toBeVisible().withTimeout(5000)
    await waitFor(mobile).toBeFocused().withTimeout(5000)
    await checkKeyboard('phone')
    await withSync(() => mobile.typeText('987654321'))
    await waitFor(value).toHaveText('+91987654321').withTimeout(5000)
    await pressDigit('phone-mobile', 0)
    await waitFor(value).toHaveText('+919876543210').withTimeout(5000)
    await expect(mobile).toHaveText('98765 43210')
    checkAndroidKeyboard(true)
    await backspace('phone-mobile')
    await waitFor(value).toHaveText('+91987654321').withTimeout(5000)
    await paste('phone-mobile', '+1 (202) 555-0123')
    await waitFor(value).toHaveText('+12025550123').withTimeout(5000)
    await expect(mobile).toHaveText('(202) 555-0123')
    await waitFor(element(by.text('US +1').withAncestor(by.id('phone-mobile-country'))))
      .toBeVisible()
      .withTimeout(5000)
    await expect(mobile).toBeFocused()
    if (device.getPlatform() === 'ios') {
      await expect(mobile).toHaveValue('(202) 555-0123')
    }
    await withSync(() => office.tap())
    await expect(mobile).not.toBeFocused()
    await expect(mobile).toHaveText('(202) 555-0123')
    await checkKeyboard('phone', device.getPlatform() === 'android' ? 'done' : undefined)
    await waitFor(office).toBeVisible(100).withTimeout(5000)
    await paste('phone-backup', '02079460958')
    await waitFor(office).toHaveText('020 7946 0958').withTimeout(5000)
    // Espresso replaceText positions the caret at the start.
    if (device.getPlatform() === 'android') {
      runAdb('shell', 'input', 'keyevent', 'KEYCODE_MOVE_END')
    }
    await backspace('phone-backup')
    await waitFor(office).toHaveText('020 7946 095').withTimeout(5000)
    await withSync(() => office.typeText('7'))
    await waitFor(office).toHaveText('020 7946 0957').withTimeout(5000)
    // The iPhone phone pad has no Return key. Focus moves on the next tap.
    if (device.getPlatform() === 'android') {
      await withSync(() => office.tapReturnKey())
      await waitFor(office).not.toBeFocused().withTimeout(5000)
    }
    await reveal('phone-submit')
    await withSync(() => save.tap())
    await waitFor(element(by.id('phone-result')))
      .toHaveText('+12025550123 · +442079460957')
      .withTimeout(5000)
    await expect(required).not.toExist()
    if (device.getPlatform() === 'ios') {
      await withSync(() => element(by.id('phone-result')).tap())
      await waitFor(office).not.toBeFocused().withTimeout(5000)
    }

    await reveal('phone-mobile-country')
    await withSync(() => element(by.id('phone-mobile-country')).tap())
    const andorra = element(by.text('Andorra +376')).atIndex(0)
    await waitFor(andorra).toBeVisible().withTimeout(45000)
    await withSync(() => andorra.tap())
    await waitFor(value).toHaveText('+3762025550123').withTimeout(5000)
    await waitFor(element(by.text('AD +376').withAncestor(by.id('phone-mobile-country'))))
      .toBeVisible()
      .withTimeout(5000)

    await reveal('phone-disabled')
    const disabled = element(by.id('phone-disabled'))
    await expect(disabled).toHaveLabel('Support number')
    await expect(disabled).toHaveText('(202) 555-0123')
    const attrs = await disabled.getAttributes()
    if (!('enabled' in attrs) || attrs.enabled) {
      throw Error('The disabled support number must not be editable')
    }
    await reveal('phone-verified')
    const verified = element(by.id('phone-verified'))
    await withSync(() => verified.tap())
    await paste('phone-verified', '+919876543210')
    await waitFor(element(by.id('phone-refused')))
      .toHaveText('Verify the new number first.')
      .withTimeout(5000)
    await expect(verified).toHaveText('(202) 555-0172')
    await expect(office).toHaveText('020 7946 0957')
  })
})
