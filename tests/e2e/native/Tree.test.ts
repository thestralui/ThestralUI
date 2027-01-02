import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Tree', () => {
  it('retains a collapsed selection and retries a separate branch in the system look', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'TreeCase' },
    })
    const selection = element(by.id('tree-selection'))
    await waitFor(selection).toBeVisible().withTimeout(180000)
    async function tap(id: string) {
      const target = element(by.id(id))
      await waitFor(target).toBeVisible().withTimeout(10000)
      await withSync(() => target.tap())
    }
    await tap('folders-toggle-inbox')
    await tap('folders-item-drafts')
    await tap('folders-toggle-inbox')
    await waitFor(selection).toHaveText('Selected drafts').withTimeout(5000)
    await tap('tree-look')
    await tap('tree-direction')
    await tap('folders-toggle-shared')
    await tap('folders-retry-shared')
    await tap('folders-item-team')
    await waitFor(selection).toHaveText('Selected drafts, team').withTimeout(5000)
  })
})
