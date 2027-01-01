import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

// Android includes the value in the content description. iOS exposes it separately.
function readingLabel(label: string, value: string) {
  return device.getPlatform() === 'android' ? `${label}, ${value}` : label
}

describe('Gauge', () => {
  it('shows the drawn and system meters with independently named readings', async () => {
    await safeLaunchApp({ newInstance: true, launchArgs: { directUseCase: 'GaugeCase' } })
    await waitFor(element(by.id('pressure')))
      .toBeVisible()
      .withTimeout(180000)
    await expect(element(by.id('pressure'))).toHaveLabel(
      readingLabel('Pressure', '1.25 bar')
    )
    await expect(
      element(by.label(readingLabel('Daily quota', '50%'))).atIndex(0)
    ).toBeVisible()
    await expect(element(by.id('system-meter'))).toBeVisible()
    await expect(element(by.id('system-group'))).toBeVisible()
    const percent = new Intl.NumberFormat('ar-EG-u-nu-arab', { style: 'percent' })
    await expect(element(by.id('quota'))).toHaveLabel(
      readingLabel('الحصة', percent.format(0.35))
    )
  })
})
