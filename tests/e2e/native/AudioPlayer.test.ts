import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('AudioPlayer', () => {
  it('plays, pauses and opens the transcript in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'AudioPlayerCase' },
    })
    for (const id of ['audio-drawn', 'audio-system']) {
      const control = element(by.id(id + '-play'))
      await waitFor(control).toBeVisible().withTimeout(180000)
      await withSync(() => control.tap())
      await waitFor(element(by.label('Pause')))
        .toBeVisible()
        .withTimeout(5000)
      await withSync(() => control.tap())
      await withSync(() => element(by.id(id + '-transcript')).tap())
      await waitFor(
        element(
          by.text(
            id === 'audio-drawn'
              ? 'Four soft chimes rise in pitch.'
              : 'Four notes, one second apart.'
          )
        )
      )
        .toBeVisible()
        .withTimeout(5000)
    }
  })
})
