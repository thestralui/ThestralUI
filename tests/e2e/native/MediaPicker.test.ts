import { by, element, expect, waitFor } from 'detox'
import { checkPicker } from './utils/check-picker'
import { safeLaunchApp, withSync } from './utils/detox'

describe('MediaPicker', () => {
  it('opens the system photo picker without clearing the previous video', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'MediaPickerCase' },
    })
    const trigger = element(by.id('media-drawn'))
    await waitFor(trigger).toBeVisible().withTimeout(180000)
    await expect(element(by.id('media-system'))).toBeVisible()
    await withSync(() => trigger.tap())
    await checkPicker('media-result')
    await expect(element(by.text('01:33'))).toExist()
  })
})
