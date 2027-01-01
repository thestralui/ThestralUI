import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('VideoPlayer', () => {
  it('plays, pauses and opens the transcript in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'VideoPlayerCase' },
    })
    const control = element(by.id('video-drawn-play'))
    await waitFor(control).toBeVisible().withTimeout(180000)
    await withSync(() => control.tap())
    await waitFor(element(by.label('Pause')))
      .toBeVisible()
      .withTimeout(5000)
    await withSync(() => control.tap())
    for (const id of ['video-system', 'video-drawn']) {
      await withSync(() => element(by.id(id + '-transcript')).tap())
      await waitFor(
        element(
          by.text(
            id === 'video-drawn'
              ? 'A golden sun rises over blue water.'
              : 'The sky brightens above the sea.'
          )
        )
      )
        .toBeVisible()
        .withTimeout(5000)
    }
  })
})
