import { by, device, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

function tapPlayer(id: string) {
  // AVKit animates its own controls while loading. Leave Detox's animation
  // tracking off on iOS and wait for the playback state after each gesture.
  const tap = () => element(by.id(id)).tap()
  return device.getPlatform() === 'ios' ? tap() : withSync(tap)
}

describe('VideoPlayer', () => {
  it('plays, pauses and opens the transcript in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'VideoPlayerCase' },
    })
    const control = element(by.id('video-drawn-play'))
    await waitFor(control).toBeVisible().withTimeout(180000)
    await tapPlayer('video-drawn-play')
    await waitFor(control).toHaveLabel('Pause').withTimeout(5000)
    await tapPlayer('video-drawn-play')
    await waitFor(control).toHaveLabel('Play').withTimeout(5000)
    for (const id of ['video-system', 'video-drawn']) {
      await tapPlayer(id + '-transcript')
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
