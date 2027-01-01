import { by, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'

describe('Timeline', () => {
  it('shows both histories and replaces a failed request after retry', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'TimelineCase' },
    })
    await waitFor(element(by.id('events-review')))
      .toBeVisible()
      .withTimeout(180000)
    await expect(element(by.id('history-record'))).toBeVisible()
    await withSync(() => element(by.text('Try again')).tap())
    await expect(element(by.text('No replies'))).toBeVisible()
  })
})
