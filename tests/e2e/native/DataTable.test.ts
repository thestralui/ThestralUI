import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('DataTable', () => {
  it('keeps selections across pages and switches to compact system records', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'DataTableCase' },
    })
    const summary = element(by.id('invoice-selection'))
    await waitFor(summary).toBeVisible().withTimeout(180000)
    async function tap(id: string) {
      const target = element(by.id(id))
      await waitFor(target).toBeVisible().withTimeout(10000)
      await withSync(() => target.tap())
    }
    await tap('invoices-select-A-12')
    await tap('invoices-pages-next')
    await tap('invoices-select-A-15')
    await waitFor(summary).toHaveText('Selected A-12, A-15').withTimeout(5000)
    await tap('table-look')
    await tap('table-width')
    await waitFor(element(by.id('invoices-records')))
      .toExist()
      .withTimeout(5000)
    await tap('invoices-sort-amount')
    await tap('invoices-select-A-02')
    await waitFor(summary).toHaveText('Selected A-12, A-15, A-02').withTimeout(5000)
  })
})
