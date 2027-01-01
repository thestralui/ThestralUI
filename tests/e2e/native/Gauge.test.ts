import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

describe('Gauge', () => {
  it('shows the drawn and system meters with independently named readings', async () => {
    await safeLaunchApp({ newInstance: true, launchArgs: { directUseCase: 'GaugeCase' } })
    await waitFor(element(by.id('pressure')))
      .toBeVisible()
      .withTimeout(180000)
    await expect(element(by.id('pressure'))).toHaveLabel('Pressure')
    await expect(element(by.label('Daily quota')).atIndex(0)).toBeVisible()
    await expect(element(by.id('system-meter'))).toBeVisible()
    await expect(element(by.id('system-group'))).toBeVisible()
    await expect(element(by.id('quota'))).toHaveLabel('الحصة')
  })
})
