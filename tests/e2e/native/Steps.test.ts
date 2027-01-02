import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

describe('Steps', () => {
  it('exposes progress and full status labels for both looks', async () => {
    await safeLaunchApp({ newInstance: true, launchArgs: { directUseCase: 'StepsCase' } })
    await waitFor(element(by.id('order-progress')))
      .toBeVisible()
      .withTimeout(180000)
    await expect(element(by.id('order-sent'))).toHaveLabel(
      'Dispatched, Current · Collected by the courier'
    )
    await expect(element(by.id('delivery-progress'))).toBeVisible()
    await expect(element(by.id('delivery-sent'))).toHaveLabel(
      'Dispatched, Current · Collected by the courier'
    )
  })
})
