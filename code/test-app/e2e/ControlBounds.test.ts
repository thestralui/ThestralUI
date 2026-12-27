import { expect } from '@jest/globals'
import { by, device, element, waitFor } from 'detox'
import { runAdb, safeLaunchApp } from './utils/detox'
import { androidDisplayScale } from './utils/touchTarget'

async function frame(id: string, matcher = by.id(id)) {
  await waitFor(element(matcher)).toExist().withTimeout(30000)
  const attrs = await element(matcher).getAttributes()
  if (!('frame' in attrs)) throw Error('Missing native frame for ' + id)
  return attrs.frame
}

describe('control bounds on native hosts', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'ControlBoundsCase' },
    })
  })

  it('expands a long toggle and reserves two separate activation regions', async () => {
    const first = await frame('localized-toggle')
    const second = await frame('short-toggle')
    const minimum =
      device.getPlatform() === 'ios'
        ? 44
        : 48 * androidDisplayScale(runAdb('shell', 'wm', 'density'))
    expect(first.height).toBeGreaterThan(minimum)
    expect(second.height).toBeGreaterThanOrEqual(minimum - 1)
    expect(first.y + first.height).toBeLessThanOrEqual(second.y + 1)
  })

  it('lays out system radio controls side by side', async () => {
    // UIKit mirrors the cell identifier onto its selection accessory.
    // Measure the two actionable rows, including their full label area.
    const radio = (id: string) =>
      frame(
        id,
        device.getPlatform() === 'ios'
          ? by.id(id).and(by.type('UICollectionViewCell'))
          : by.id(id)
      )
    const first = await radio('first-radio')
    const second = await radio('second-radio')
    expect(Math.abs(first.y - second.y)).toBeLessThan(2)
    expect(Math.abs(first.x - second.x)).toBeGreaterThanOrEqual(
      Math.min(first.width, second.width) - 1
    )
  })

  it('keeps the system checkbox disabled', async () => {
    // Android puts the React test tag on the host. Only its Material
    // child owns the enabled state. UIKit forwards the ID to the widget.
    const checkbox =
      device.getPlatform() === 'android'
        ? by.type('com.google.android.material.checkbox.MaterialCheckBox')
        : by.id('disabled-checkbox')
    await frame('disabled-checkbox', checkbox)
    const attrs = await element(checkbox).getAttributes()
    if (!('enabled' in attrs)) throw Error('Missing native enabled state')
    expect(attrs.enabled).toBe(false)
  })

  it('presents a vertical system slider', async () => {
    // UIKit mirrors the test ID from the host onto the actual UISlider.
    // Read its screen frame so a tall wrapper cannot mask a horizontal track.
    const slider = await frame(
      'vertical-slider',
      device.getPlatform() === 'ios' ? by.type('UISlider') : by.id('vertical-slider')
    )
    expect(slider.height).toBeGreaterThan(slider.width)
  })

  it('keeps the label in a narrow choice and fits a localized row in its slot', async () => {
    const row = await frame('checked-row')
    const title = await frame('checked-title')
    expect(title.width).toBeGreaterThan(0)
    expect(title.x).toBeGreaterThanOrEqual(row.x - 1)
    expect(title.x + title.width).toBeLessThanOrEqual(row.x + row.width + 1)
    const slot = await frame('list-slot')
    const localized = await frame('localized-row')
    expect(localized.height).toBeLessThanOrEqual(slot.height + 1)
  })
})
