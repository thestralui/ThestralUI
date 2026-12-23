import assert from 'node:assert/strict'
import { by, device, element, expect, waitFor } from 'detox'
import { safeLaunchApp, withSync } from './utils/detox'
import { readDeviceHierarchy } from './utils/nativeCrossPlatformHierarchy'

const target = (id: string) => element(by.id(id))

function expectAndroidPressNames(names: Record<string, string>) {
  if (device.getPlatform() !== 'android') return
  const nodes = readDeviceHierarchy()
  for (const [id, name] of Object.entries(names)) {
    const host = nodes.find((node) => node['resource-id'] === id)
    assert.equal(host?.['content-desc'], name, id)
    if (id === 'review-close') assert.equal(host.class, 'android.widget.Button')
  }
}

async function expectRenderedText(id: string, value: string) {
  await waitFor(element(by.text(value)))
    .toBeVisible()
    .withTimeout(5000)
  await expect(target(id)).toHaveText(value)
}

async function switchCenter() {
  const area = await target('alerts-area').getAttributes()
  const control = await target('alerts-switch').getAttributes()
  if (!('frame' in area && 'frame' in control)) throw Error('Missing switch frames')
  const pointsPerUnit = 64 / area.frame.height
  return {
    x: (control.frame.x + control.frame.width / 2 - area.frame.x) * pointsPerUnit,
    y: (control.frame.y + control.frame.height / 2 - area.frame.y) * pointsPerUnit,
  }
}

for (const disableGestureHandler of [false, true]) {
  describe(`Press targets with ${disableGestureHandler ? 'responders' : 'gestures'}`, () => {
    beforeAll(async () => {
      await safeLaunchApp({
        newInstance: true,
        launchArgs: { directUseCase: 'PressTargetCase', disableGestureHandler },
      })
      await waitFor(target('trip-button')).toBeVisible().withTimeout(180000)
    })

    it('exposes the current nested text and explicit label on the press host', async () => {
      await expect(target('trip-button')).toHaveLabel('Save trip')
      expectAndroidPressNames({ 'trip-button': 'Save trip' })
      await target('trip-button').tap()
      await waitFor(element(by.text('Saved trip')))
        .toBeVisible()
        .withTimeout(5000)
      await expect(target('trip-button')).toHaveLabel('Saved trip')
      await expect(target('count-button')).toHaveLabel('Add trip')
      await expect(target('trip-tab-saved')).toHaveLabel('saved')
      await expect(target('alerts-switch')).toHaveLabel('Trip alerts')
      await expect(target('review-close')).toHaveLabel('Finish review')
      expectAndroidPressNames({
        'trip-button': 'Saved trip',
        'count-button': 'Add trip',
        'trip-tab-saved': 'saved',
        'alerts-switch': 'Trip alerts',
        'review-close': 'Finish review',
      })
    })

    it('accepts the four corners of a 44 pt target around a 16 pt button', async () => {
      await expect(target('visual-frames')).toHaveText('16x16 64x40')
      let count = 0
      for (const x of [10, 53]) {
        for (const y of [10, 53]) {
          await target('count-area').tap({ x, y })
          await expectRenderedText('trip-count', String(++count))
        }
      }
    })

    it('selects a compact 64 by 40 tab from above its visible frame', async () => {
      await withSync(async () => {
        await target('tab-area').tap({ x: 104, y: 11 })
        await expect(target('saved-trips')).toBeVisible()
      })
    })

    it('toggles the system switch at the edge of its 44 pt target', async () => {
      const { x, y } = await switchCenter()
      await target('alerts-area').tap({ x, y: Math.ceil(y - 22) })
      await expectRenderedText('alerts-state', 'Enabled')
      await target('alerts-area').tap({ x, y: Math.floor(y + 21) })
      await expectRenderedText('alerts-state', 'Disabled')
      await target('alerts-switch').tap()
      await waitFor(target('alerts-state')).toHaveText('Enabled').withTimeout(5000)
    })
  })
}
