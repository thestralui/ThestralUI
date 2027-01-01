import { device, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { useSoftwareKeyboard } from './utils/keyboard'
import { controlParts } from './utils/navigation'

const part = controlParts('drawer')

describe('Drawer', () => {
  useSoftwareKeyboard()

  it('keeps filters usable with the keyboard and respects the owner on dismissal', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'DrawerCase' },
    })
    await waitFor(part('drawn-open')).toBeVisible().withTimeout(180000)
    await withSync(() => part('drawn-open').tap())
    const panel = part('drawn-panel')
    await waitFor(panel).toBeVisible().withTimeout(5000)
    await panel.swipe('left', 'slow', 0.1, 0.94, 0.7)
    await expect(panel).toBeVisible()
    const query = part('query')
    await withSync(() => query.tap())
    await withSync(() => query.typeText('park'))
    await expect(query).toBeFocused()
    await expect(query).toBeVisible()
    await withSync(() => query.tapReturnKey())
    await withSync(() => part('apply').tap())
    await waitFor(part('count')).toHaveText('Route stops (2)').withTimeout(5000)
    await waitFor(panel).not.toBeVisible().withTimeout(5000)

    const system = part('system-panel')
    await withSync(() => part('system-open').tap())
    await waitFor(system).toBeVisible().withTimeout(5000)
    const left = await system.getAttributes()
    await withSync(() => part('edit').tap())
    if (device.getPlatform() === 'android') await device.pressBack()
    else await withSync(() => part('system-close').tap())
    await waitFor(part('warning')).toBeVisible().withTimeout(5000)
    await withSync(() => part('discard').tap())
    await waitFor(system).not.toBeVisible().withTimeout(5000)
    await withSync(() => part('switch').tap())
    await withSync(() => part('system-open').tap())
    await waitFor(system).toBeVisible().withTimeout(5000)
    const right = await system.getAttributes()
    if (!('frame' in left && 'frame' in right && left.frame.x < right.frame.x)) {
      throw Error('The RTL start panel should be to the right of the end panel')
    }
    if (device.getPlatform() === 'android') await device.pressBack()
    else await withSync(() => part('system-close').tap())
    await waitFor(system).not.toBeVisible().withTimeout(5000)
  })
})
