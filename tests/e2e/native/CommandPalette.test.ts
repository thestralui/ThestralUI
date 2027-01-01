import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('CommandPalette', () => {
  it('runs commands in an inline search inside both dialogs', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'CommandPaletteCase' },
    })

    const first = element(by.id('actions'))
    await waitFor(first).toBeVisible().withTimeout(180000)
    for (const [i, id] of ['actions', 'quick'].entries()) {
      if (i === 1) await withSync(() => element(by.id('switch-look')).tap())
      await withSync(() => element(by.id(id)).tap())
      const input = element(by.id(id + '-query'))
      await waitFor(input).toBeVisible().withTimeout(10000)
      await withSync(() => input.typeText('add'))
      const command = element(by.id('new-task'))
      await waitFor(command).toBeVisible().withTimeout(5000)
      await withSync(() => command.tap())
      await waitFor(element(by.id('task-count')))
        .toHaveText('Tasks ' + (i + 1))
        .withTimeout(10000)
    }
  })
})
