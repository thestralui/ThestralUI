import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { waitForSheetItem } from './utils/navigation'

describe('DatePicker', () => {
  it('discards cancelled days and applies a leap day', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'DatePickerCase' },
    })
    const trigger = element(by.id('visit'))
    await waitFor(trigger).toBeVisible().withTimeout(180000)
    await waitFor(element(by.id('meeting')))
      .toBeVisible()
      .withTimeout(10000)
    for (const action of ['cancel', 'apply']) {
      await withSync(() => trigger.tap())
      const day = await waitForSheetItem('visit-2024-02-29')
      await withSync(() => day.tap())
      const button = element(by.id('visit-' + action))
      await withSync(() => button.tap())
      await waitFor(button).not.toExist().withTimeout(10000)
      await waitFor(element(by.id('visit-day')))
        .toHaveText(action === 'cancel' ? '28' : '29')
        .withTimeout(10000)
    }
  })
})
