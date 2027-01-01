import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Chart', () => {
  it('inspects the drawn series and opens the data disclosure', async () => {
    await safeLaunchApp({ newInstance: true, launchArgs: { directUseCase: 'ChartCase' } })
    const plot = element(by.id('flow'))
    await waitFor(plot).toBeVisible().withTimeout(180000)
    // The Swift Charts accessibility surface shares the host's test identifier.
    await expect(element(by.id('weekly')).atIndex(0)).toBeVisible()
    await expect(element(by.id('flow-value'))).not.toExist()
    await withSync(() => plot.tap({ x: 8, y: 40 }))
    await waitFor(element(by.id('flow-value')))
      .toHaveText('Mon · −$8')
      .withTimeout(5000)
    await withSync(() => element(by.id('flow-disclosure')).tap())
    await expect(element(by.text('Dollars'))).toBeVisible()
    await expect(element(by.text('−$1'))).toBeVisible()
  })
})
