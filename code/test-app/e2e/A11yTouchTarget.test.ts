import { by, device, element, waitFor } from 'detox'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { compare, loadBaseline } from '../../../scripts/lib/exceptions'
import { runAdb, safeLaunchApp } from './utils/detox'
import {
  androidDisplayScale,
  checkDeviceFrames,
  nativeFrameFindings,
  runIdentity,
  targetIds,
  type DeviceFrames,
} from './utils/touchTarget'

describe('P-11 native gesture targets', () => {
  let report: DeviceFrames

  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NativeTouchTargetsCase' },
    })
    await waitFor(element(by.id('sizes-button-default')))
      .toExist()
      .withTimeout(180000)
    const platform = device.getPlatform()
    const pixelsPerUnit =
      platform === 'ios' ? 1 : androidDisplayScale(runAdb('shell', 'wm', 'density'))
    report = { platform, pixelsPerUnit, ...runIdentity(), frames: [] }
    for (const id of targetIds(platform)) {
      const attrs = await element(by.id(id)).getAttributes()
      if (!('frame' in attrs)) throw Error(`Expected one native frame for ${id}`)
      const { width, height } = attrs.frame
      report.frames.push({ id, width, height })
    }
  })

  it('rejects a real pressable one unit below the platform minimum', () => {
    const seeds = report.frames.filter((frame) => frame.id.startsWith('sizes-seed-'))
    assert.deepEqual(
      seeds.map(
        (frame) =>
          nativeFrameFindings(report.platform, frame.id, frame, report.pixelsPerUnit)
            .length
      ),
      [0, 1]
    )
  })

  it('measures the default size of each pressable family on device', async () => {
    const findings = checkDeviceFrames(report, device.getPlatform())
    if (process.env.A11Y_DEVICE_TARGETS_REPORT) {
      await writeFile(process.env.A11Y_DEVICE_TARGETS_REPORT, JSON.stringify(report), {
        flag: 'wx',
      })
    } else {
      const baseline = await loadBaseline(
        `touch-target-device-${device.getPlatform()}`,
        resolve(__dirname, '../../..')
      )
      assert.deepEqual(compare(findings, baseline), {
        new: [],
        expired: [],
        stale: [],
        surplus: [],
      })
    }
  })
})
