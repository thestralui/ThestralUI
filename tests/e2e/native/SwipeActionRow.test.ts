import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { controlParts } from './utils/navigation'

const part = controlParts('swipe')

describe('SwipeActionRow', () => {
  it('reveals drawn actions in both directions and activates the platform action', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'SwipeActionRowCase' },
    })
    const body = part('drawn-open')
    const summary = part('summary')
    await waitFor(body).toBeVisible().withTimeout(180000)
    await withSync(() => body.swipe('right', 'slow', 0.2, 0.35, 0.5))
    await withSync(() => body.tap())
    await waitFor(summary).toHaveText('Opened 1 · Archived 0 · Saved 0').withTimeout(5000)
    await body.swipe('left', 'slow', 0.55, 0.75, 0.5)
    await waitFor(part('drawn-action')).toBeVisible().withTimeout(5000)
    await expect(summary).toHaveText('Opened 1 · Archived 0 · Saved 0')
    await withSync(() => part('drawn-action').tap())
    await waitFor(summary).toHaveText('Opened 1 · Archived 1 · Saved 0').withTimeout(5000)
    await part('rtl-body').swipe('right', 'slow', 0.55, 0.25, 0.5)
    await waitFor(part('rtl-action')).toBeVisible().withTimeout(5000)
    await withSync(() => part('rtl-action').tap())
    await waitFor(part('boarding')).toHaveText('تم الحفظ').withTimeout(5000)
    if (device.getPlatform() === 'ios') {
      const cell = element(by.type('UICollectionViewCell').and(by.label('Train passes')))
      await cell.swipe('left', 'fast', 0.88, 0.94, 0.5)
    } else {
      await withSync(() => part('fallback-save').tap())
    }
    await waitFor(summary).toHaveText('Opened 1 · Archived 1 · Saved 1').withTimeout(5000)
  })
})
