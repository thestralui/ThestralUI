import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

describe('QRCode', () => {
  it('shows both symbols and their alternatives', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'QRCodeCase' },
    })
    await waitFor(element(by.label('Gallery admission')))
      .toBeVisible()
      .withTimeout(180000)
    await expect(element(by.label('تذكرة الدخول'))).toBeVisible()
    // UIKit centers its caption in a larger line box than the layout slot.
    await waitFor(element(by.text('Ticket B42')))
      .toExist()
      .withTimeout(5000)
    await waitFor(element(by.text('التذكرة ٤٢')))
      .toExist()
      .withTimeout(5000)
  })
})
