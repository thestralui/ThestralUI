import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { controlParts } from './utils/navigation'

const part = controlParts('mix')

describe('ReorderableList', () => {
  it('moves a track by local drag and returns it with the row buttons', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'ReorderableListCase' },
    })
    const source = part('handle-north')
    const summary = part('summary')
    await waitFor(source).toBeVisible().withTimeout(180000)
    await expect(summary).toHaveText('Moves 0 · north, west, east')
    await expect(part('up-north')).not.toExist()
    await expect(part('down-east')).not.toExist()
    await source.longPressAndDrag(
      1000,
      0.5,
      0.5,
      part('handle-east'),
      0.5,
      0.5,
      'slow',
      350
    )
    await waitFor(summary).toHaveText('Moves 1 · west, east, north').withTimeout(5000)
    await expect(part('title-north')).toHaveText('3. Northern Lights')
    await expect(part('down-north')).not.toExist()
    await withSync(() => part('up-north').tap())
    await waitFor(summary).toHaveText('Moves 2 · west, north, east').withTimeout(5000)
    await withSync(() => part('up-north').tap())
    await waitFor(summary).toHaveText('Moves 3 · north, west, east').withTimeout(5000)
    await expect(part('title-north')).toHaveText('1. Northern Lights')
    await withSync(() => element(by.id('queue-down-north')).tap())
    await waitFor(element(by.id('queue-row-north')))
      .toBeVisible()
      .withTimeout(5000)
    await expect(element(by.id('queue-change'))).toHaveText('north · 0 to 1')
  })
})
