import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('MediaPicker', () => {
  it('cancels the system photo picker without losing the previous video', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'MediaPickerCase' },
    })
    const trigger = element(by.id('media-drawn'))
    await waitFor(trigger).toBeVisible().withTimeout(180000)
    await withSync(() => trigger.tap())
    if (device.getPlatform() === 'android') await device.pressBack()
    else await element(by.label('Cancel')).tap()
    await waitFor(element(by.id('media-result')))
      .toHaveText('Cancelled')
      .withTimeout(10000)
    await expect(element(by.text('01:33'))).toBeVisible()
    await expect(element(by.id('media-system'))).toBeVisible()
  })
})
