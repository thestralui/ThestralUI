import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('ColorPicker', () => {
  it('cancels a draft and applies an uppercase hex edit once', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'ColorPickerCase' },
    })
    const accent = element(by.id('accent'))
    const code = element(by.id('accent-code'))
    const edits = element(by.id('accent-edits'))
    const highlight = element(
      device.getPlatform() === 'ios'
        ? by.id('highlight').and(by.type('UIColorWell'))
        : by.id('highlight')
    )
    await waitFor(accent).toBeVisible().withTimeout(180000)
    await expect(highlight).toBeVisible()
    for (const action of ['cancel', 'apply']) {
      await withSync(() => accent.tap())
      const hex = element(by.id('accent-hex'))
      await waitFor(hex).toBeVisible().withTimeout(10000)
      await expect(hex).toHaveText('#175f82')
      await withSync(() => hex.tap())
      await withSync(() => hex.replaceText('#AF50DC'))
      await waitFor(hex).toHaveText('#AF50DC').withTimeout(5000)
      await withSync(() => hex.tapReturnKey())
      const button = element(by.id('accent-' + action))
      await waitFor(button).toBeVisible().withTimeout(10000)
      await withSync(() => button.tap())
      await waitFor(code)
        .toHaveText(action === 'cancel' ? '#175f82' : '#af50dc')
        .withTimeout(10000)
      await waitFor(accent).toBeVisible().withTimeout(10000)
    }
    await expect(edits).toHaveText('Changes: 1')
    if (device.getPlatform() === 'android') {
      await withSync(() => highlight.tap())
      await device.pressBack()
      await waitFor(highlight).toBeVisible().withTimeout(10000)
      await expect(element(by.id('highlight-value'))).toHaveText('#e9b349')
    }
  })
})
