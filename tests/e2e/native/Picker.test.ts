import { by, device, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Picker', () => {
  it('chooses a system menu item and steps over a disabled wheel row', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'PickerCase' },
    })
    const seat = element(by.id('seat-menu'))
    await waitFor(seat).toBeVisible().withTimeout(180000)
    await withSync(() => seat.tap())
    const windowSeat = element(
      device.getPlatform() === 'android' ? by.text('Window') : by.id('seat-window')
    )
    await waitFor(windowSeat).toBeVisible().withTimeout(10000)
    await withSync(() => windowSeat.tap())
    await waitFor(element(by.id('seat-summary')))
      .toHaveText('Window')
      .withTimeout(10000)
    const departure = element(by.id('departure-summary'))
    await withSync(() => element(by.id('departure-wheel-next')).tap())
    await waitFor(departure).toHaveText('Afternoon').withTimeout(5000)
    await withSync(() => element(by.id('departure-wheel-previous')).tap())
    await waitFor(departure).toHaveText('Morning').withTimeout(5000)
    await waitFor(element(by.id('departure-edits')))
      .toHaveText('Changes: 2')
      .withTimeout(5000)
  })
})
