import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Pagination', () => {
  it('accepts a drawn page and keeps the controlled system page after refusal', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'PaginationCase' },
    })

    const next = element(by.id('pages-next'))
    await waitFor(next).toBeVisible().withTimeout(180000)
    await withSync(() => next.tap())
    await waitFor(element(by.id('page-accepted')))
      .toHaveText('Orders 3')
      .withTimeout(5000)
    const system = element(by.id('links-next'))
    await withSync(() => system.tap())
    await withSync(() => system.tap())
    await waitFor(element(by.id('page-requested')))
      .toHaveText('Requested 3')
      .withTimeout(5000)
    await withSync(() => element(by.id('pages-rtl-next')).tap())
    await waitFor(element(by.id('pages-rtl-current')))
      .toHaveText('الصفحة ٨ من ١٢')
      .withTimeout(5000)
  })
})
