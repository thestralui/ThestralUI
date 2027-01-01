import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { useSoftwareKeyboard } from './utils/keyboard'

describe('SignaturePad', () => {
  useSoftwareKeyboard()
  it('captures finger strokes in both looks and submits a typed alternative', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'SignaturePadCase' },
    })
    const part = (id: string) => element(by.id('sign-' + id))
    await waitFor(part('drawn-surface')).toBeVisible().withTimeout(180000)
    for (const mode of ['drawn', 'system']) {
      await part(mode + '-surface').swipe('right', 'slow', 0.55, 0.2, 0.5)
      await waitFor(part(mode + '-count'))
        .toHaveText('Strokes: 1')
        .withTimeout(5000)
      await withSync(() => part(mode + '-undo').tap())
      await waitFor(part(mode + '-count'))
        .toHaveText('Strokes: 0')
        .withTimeout(5000)
    }
    await withSync(() => part('drawn-type').tap())
    await withSync(() => part('drawn-name').tap())
    await part('drawn-name').replaceText('Alex Chen')
    await waitFor(part('result')).toHaveText('Alex Chen').withTimeout(5000)
  })
})
