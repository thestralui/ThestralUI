import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('FilePicker', () => {
  it('opens the document chooser and keeps the selection on cancel', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'FilePickerCase' },
    })
    const trigger = element(by.id('file-drawn'))
    await waitFor(trigger).toBeVisible().withTimeout(180000)
    await withSync(() => trigger.tap())
    if (device.getPlatform() === 'android') await device.pressBack()
    else await element(by.label('Cancel')).tap()
    await waitFor(element(by.id('file-result')))
      .toHaveText('Cancelled')
      .withTimeout(10000)
    await expect(element(by.text('\u2068January.pdf\u2069'))).toBeVisible()
    await expect(element(by.id('file-system'))).toBeVisible()
  })
})
