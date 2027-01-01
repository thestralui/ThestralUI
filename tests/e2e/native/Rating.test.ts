import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, safeLaunchApp, withSync } from './utils/detox'
import { androidDisplayScale } from './utils/touchTarget'
import { controlParts } from './utils/navigation'

const part = controlParts('rating')
const score = (id: string, text: RegExp) =>
  waitFor(element(by.id('rating-' + id + '-score').and(by.text(text))))
    .toBeVisible()
    .withTimeout(5000)

describe('Rating', () => {
  it('adjusts both looks, clears a score and selects half a star from the RTL edge', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'RatingCase' },
    })
    await waitFor(part('drawn')).toBeVisible().withTimeout(180000)
    await withSync(() => part('drawn-more').tap())
    await score('drawn', /.*4.*out of.*5.*/)
    await withSync(() => part('system-less').tap())
    await score('system', /.*3\.5.*out of.*5.*/)
    if (device.getPlatform() === 'android') {
      await expect(
        element(by.type('ui.thestral.presentation.ControlledRatingBar'))
      ).toBeVisible()
    }
    const track = part('rtl')
    const attributes = await track.getAttributes()
    if (!('frame' in attributes)) throw Error('Missing RTL rating frame')
    const scale =
      device.getPlatform() === 'android'
        ? androidDisplayScale(runAdb('shell', 'wm', 'density'))
        : 1
    const { width, height } = attributes.frame
    await withSync(() =>
      track.tap({ x: (width * 0.95) / scale, y: height / (2 * scale) })
    )
    await score('rtl', /.*٠٫٥.*من.*٥.*/)
    await withSync(() => part('drawn-clear').tap())
    await score('drawn', /Unrated/)
  })
})
