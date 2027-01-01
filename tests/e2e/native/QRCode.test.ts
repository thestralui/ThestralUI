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
    await expect(element(by.text('Ticket B42'))).toBeVisible()
    await expect(element(by.label('تذكرة الدخول'))).toBeVisible()
    await expect(element(by.text('التذكرة ٤٢'))).toBeVisible()
  })
})
