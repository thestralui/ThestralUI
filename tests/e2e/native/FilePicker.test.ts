import { by, element, expect, waitFor } from 'detox'
import { checkPicker } from './utils/check-picker'
import { safeLaunchApp, withSync } from './utils/detox'

describe('FilePicker', () => {
  it('opens Files without clearing the existing document', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'FilePickerCase' },
    })
    const trigger = element(by.id('file-drawn'))
    await waitFor(trigger).toBeVisible().withTimeout(180000)
    await expect(element(by.id('file-system'))).toBeVisible()
    await withSync(() => trigger.tap())
    await checkPicker('file-result')
    await expect(element(by.text('\u2068January.pdf\u2069'))).toExist()
  })
})
