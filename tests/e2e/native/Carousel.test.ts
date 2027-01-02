import { by, element, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Carousel', () => {
  it('turns pages in both looks', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'CarouselCase' },
    })
    for (const id of ['gallery-drawn', 'gallery-system']) {
      const viewport = by.id(id + '-viewport')
      const view = element(viewport)
      const page = (name: string) => element(by.text(name).withAncestor(viewport))
      await waitFor(view).toBeVisible().withTimeout(180000)
      await withSync(() => view.swipe('left', 'fast', 0.75))
      await waitFor(page('Stone ford')).toBeVisible().withTimeout(5000)
      await withSync(() => view.swipe('right', 'fast', 0.75))
      await waitFor(page('Old mill')).toBeVisible().withTimeout(5000)
    }
  })
})
