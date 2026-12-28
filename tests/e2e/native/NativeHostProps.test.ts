import { by, element, waitFor } from 'detox'
import { safeLaunchApp } from './utils/detox'

describe('native image and editor host props', () => {
  it('decodes both srcSet frames and mounts the editor after an elevation reset', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NativeHostPropsCase' },
    })
    await waitFor(element(by.id('editor-reset')))
      .toHaveText('Save')
      .withTimeout(30000)
    await waitFor(element(by.id('loaded-images')))
      .toHaveText('loaded')
      .withTimeout(30000)
  })
})
