import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Carousel', () => {
  it('turns pages in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'CarouselCase' },
    })
    for (const id of ['gallery-drawn', 'gallery-system']) {
      const view = element(by.id(id + '-viewport'))
      await waitFor(view).toBeVisible().withTimeout(180000)
      await withSync(() => view.swipe('left', 'fast', 0.75))
      await waitFor(element(by.id(id + '-caption')))
        .toHaveText('\u2068Stone ford\u2069, 2 of 3')
        .withTimeout(5000)
      await withSync(() => element(by.id(id + '-previous')).tap())
      await waitFor(element(by.id(id + '-caption')))
        .toHaveText('\u2068Old mill\u2069, 1 of 3')
        .withTimeout(5000)
    }
  })
})
