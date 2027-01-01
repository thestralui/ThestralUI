import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
describe('DatePicker', () => {
  it('discards cancelled days and applies a leap day', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'DatePickerCase' },
    })
    const trigger = element(by.id('visit'))
    await waitFor(trigger).toBeVisible().withTimeout(180000)
    await expect(element(by.id('meeting'))).toBeVisible()
    for (const action of ['cancel', 'apply']) {
      await withSync(() => trigger.tap())
      const day = element(by.id('visit-2024-02-29'))
      await waitFor(day).toBeVisible().withTimeout(10000)
      await withSync(() => day.tap())
      await withSync(() => element(by.id('visit-' + action)).tap())
      await waitFor(element(by.id('visit-day')))
        .toHaveText(action === 'cancel' ? '28' : '29')
        .withTimeout(10000)
    }
  })
})
