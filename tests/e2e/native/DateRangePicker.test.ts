import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { waitForSheetItem } from './utils/navigation'

describe('DateRangePicker', () => {
  it('selects a one-day stay and cancels the system chooser', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'DateRangePickerCase' },
    })
    const stay = element(by.id('stay'))
    await waitFor(stay).toBeVisible().withTimeout(180000)
    await withSync(() => stay.tap())
    const apply = element(by.id('stay-apply'))
    await waitFor(apply).toBeVisible().withTimeout(10000)
    const day = await waitForSheetItem('stay-2024-12-19')
    await withSync(async () => {
      await day.tap()
      await waitFor(element(by.text('Start date · Dec 19, 2024')))
        .toBeVisible()
        .withTimeout(10000)
      await waitFor(element(by.text('End date · —')))
        .toBeVisible()
        .withTimeout(10000)
      // Send two distinct taps at the same iOS coordinates, outside the double-tap interval.
      if (device.getPlatform() === 'ios') {
        await new Promise<void>((done) => {
          setTimeout(done, 400)
        })
      }
      await day.tap()
    })
    await waitFor(element(by.text('End date · Dec 19, 2024')))
      .toBeVisible()
      .withTimeout(10000)
    await withSync(() => apply.tap())
    await waitFor(element(by.id('stay-days')))
      .toHaveText('19 – 19')
      .withTimeout(10000)
    await withSync(() => element(by.id('trip')).tap())
    if (device.getPlatform() === 'android') await device.pressBack()
    else await withSync(() => element(by.id('trip-cancel')).tap())
    await expect(element(by.id('trip-clear'))).not.toExist()
  })
})
