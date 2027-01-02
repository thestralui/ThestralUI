import { by, element, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

describe('VideoPlayer', () => {
  it('plays, pauses and opens the transcript in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'VideoPlayerCase' },
    })
    const control = element(by.id('video-drawn-play'))
    await waitFor(control).toBeVisible().withTimeout(180000)
    // Waiting for native animations to idle can outlast this six-second
    // clip. Synchronize each gesture with its visible result instead.
    await control.tap()
    await waitFor(control).toHaveLabel('Pause').withTimeout(5000)
    await control.tap()
    await waitFor(control).toHaveLabel('Play').withTimeout(5000)
    for (const id of ['video-system', 'video-drawn']) {
      await element(by.id(id + '-transcript')).tap()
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
