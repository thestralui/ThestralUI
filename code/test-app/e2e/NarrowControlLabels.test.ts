import { by, element, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

describe('native button title layout', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NarrowControlLabels' },
    })
  })
  it.each(['transform', 'hindi', 'arabic'])(
    'keeps every line of %s inside the label',
    async (name) => {
      await waitFor(element(by.id(name)))
        .toHaveText('fits')
        .withTimeout(30000)
    }
  )
})
