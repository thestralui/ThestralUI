import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, safeLaunchApp, withSync } from './utils/detox'
import { androidDisplayScale } from './utils/touchTarget'
import { controlParts } from './utils/navigation'

const part = controlParts('rating')
const score = (id: string, text: RegExp) =>
  waitFor(element(by.id('rating-' + id + '-score').and(by.text(text))))
    .toBeVisible()
    .withTimeout(5000)

async function tapTrack(id: string, fraction: number) {
  const track = part(id)
  const attributes = await track.getAttributes()
  if (!('frame' in attributes)) throw Error('Missing rating frame for ' + id)
  const scale =
    device.getPlatform() === 'android'
      ? androidDisplayScale(runAdb('shell', 'wm', 'density'))
      : 1
  const { width, height } = attributes.frame
  await withSync(() =>
    track.tap({ x: (width * fraction) / scale, y: height / (2 * scale) })
  )
}

describe('Rating', () => {
  it('adjusts both looks, clears a score and selects half a star from the RTL edge', async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'RatingCase' },
    })
    await waitFor(part('drawn')).toBeVisible().withTimeout(180000)
    await tapTrack('drawn', 0.75)
    await score('drawn', /.*4.*out of.*5.*/)
    await tapTrack('system', 0.65)
    await score('system', /.*3\.5.*out of.*5.*/)
    if (device.getPlatform() === 'android') {
      await expect(
        element(by.type('ui.thestral.presentation.ControlledRatingBar'))
      ).toBeVisible()
    }
    await tapTrack('rtl', 0.95)
    await score('rtl', /.*٠٫٥.*من.*٥.*/)
    await withSync(() => part('drawn-clear').tap())
    await score('drawn', /Unrated/)
  })
})
