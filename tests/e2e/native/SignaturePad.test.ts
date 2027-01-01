import { by, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { useSoftwareKeyboard } from './utils/keyboard'
import { controlParts } from './utils/navigation'

describe('SignaturePad', () => {
  useSoftwareKeyboard()
  it('captures finger strokes in both looks and submits a typed alternative', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'SignaturePadCase' },
    })
    const part = controlParts('sign')
    await waitFor(part('drawn-surface')).toBeVisible().withTimeout(180000)
    for (const mode of ['drawn', 'system']) {
      if (mode === 'system') {
        // Start in the scroll gutter. A drag on the paper draws another stroke.
        await waitFor(part('system-undo'))
          .toBeVisible()
          .whileElement(by.id('sign-scroll'))
          .scroll(100, 'down', 0.98, 0.8)
      }
      await part(mode + '-surface').swipe('right', 'slow', 0.55, 0.2, 0.5)
      await waitFor(part(mode + '-count'))
        .toHaveText('Strokes: 1')
        .withTimeout(5000)
      await withSync(() => part(mode + '-undo').tap())
      await waitFor(part(mode + '-count'))
        .toHaveText('Strokes: 0')
        .withTimeout(5000)
    }
    await part('scroll').scrollTo('top', 0.98, 0.25)
    await withSync(() => part('drawn-type').tap())
    await withSync(() => part('drawn-name').tap())
    await part('drawn-name').replaceText('Alex Chen')
    await waitFor(part('result')).toHaveText('Alex Chen').withTimeout(5000)
  })
})
