import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Calendar', () => {
  it('selects leap day and keeps the platform calendar empty', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'CalendarCase' },
    })
    const leap = element(by.id('arrival-2024-02-29'))
    await waitFor(leap).toBeVisible().withTimeout(180000)
    await withSync(() => leap.tap())
    await expect(element(by.id('arrival-summary'))).toHaveText('Feb 29, 2024')
    await expect(element(by.id('departure-summary'))).toHaveText('Choose a date')
    await expect(element(by.id('departure'))).toExist()
  })
})
