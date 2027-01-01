import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Combobox', () => {
  it('searches a drawn sheet and removes a system token', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'ComboboxCase' },
    })

    const owner = element(by.id('owner'))
    await waitFor(owner).toBeVisible().withTimeout(180000)
    await withSync(() => owner.tap())
    await waitFor(element(by.id('alex-research')))
      .toBeVisible()
      .withTimeout(10000)
    await withSync(() => owner.typeText('research'))
    await withSync(() => element(by.id('alex-research')).tap())
    await waitFor(element(by.id('owner-value')))
      .toHaveText('Owner ID b')
      .withTimeout(10000)
    const remove = element(by.id('reviewers-remove-d'))
    await waitFor(remove).toBeVisible().withTimeout(5000)
    await withSync(() => remove.tap())
    await waitFor(element(by.id('reviewer-values')))
      .toHaveText('Reviewers ')
      .withTimeout(5000)
  })
})
