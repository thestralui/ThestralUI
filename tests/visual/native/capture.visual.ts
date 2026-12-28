import { afterAll, beforeAll, describe, it } from '@jest/globals'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as settle } from 'node:timers/promises'
import { by, device, element, waitFor } from 'detox'
import { runAdb, safeLaunchApp } from '../../e2e/native/utils/detox'
import { families, schemes } from '../matrix'
import { setAndroidAppearance } from './android'
import { captureIOSFrame } from './iosFrame'

type Family = keyof typeof families
const config = process.env.NATIVE_VISUAL_CONFIG!
const output = join('test-results/native-visual/actual', 'styled', config)
const id = (value: string) => element(by.id(value)).atIndex(0)
const text = (value: string) => element(by.text(value)).atIndex(0)

const states: Partial<Record<Family, () => Promise<void>>> = {
  Accordion: () => text('Inspection details').tap(),
  Alert: () => text('Show details').tap(),
  AlertDialog: () => text('Show Alert').tap(),
  ContextMenu: () => text('Context target').longPress(1850),
  Dialog: () => text('Show Dialog').tap(),
  Menu: () => text('Open').tap(),
  Popover: () => text('Open editor').tap(),
  Progress: () => id('progress-set-90').tap(),
  ScrollView: () => id('scroll-to-end-btn').tap(),
  Select: () => text('Record 1').tap(),
  Sheet: () => text('Open').tap(),
  Tabs: () => id('settings-tab-Connections').tap(),
  Toast: () => id('toast-loading').tap(),
}

for (const scheme of schemes) {
  describe(`${config} ${scheme}`, () => {
    beforeAll(async () => {
      if (device.id !== process.env.NATIVE_VISUAL_DEVICE) throw Error('Unexpected device')
      if (device.getPlatform() === 'ios') {
        execFileSync('xcrun', ['simctl', 'ui', device.id, 'appearance', scheme])
      } else {
        setAndroidAppearance(device.id, scheme)
      }
      mkdirSync(output, { recursive: true })
      await safeLaunchApp({
        newInstance: true,
        launchArgs: { directUseCase: 'NativeVisualCases' },
      })
      await waitFor(id(`native-visual-${config}-${scheme}-reduced-1`))
        .toExist()
        .withTimeout(70000)
    })
    afterAll(async () => {
      await device.terminateApp()
    })
    for (const family of Object.keys(families) as Family[]) {
      it(family, async () => {
        const url = `thestralui-test-app://visual/${family}`
        if (device.getPlatform() === 'android') {
          // Deliver the link to the singleTask activity without waiting for a new launch.
          runAdb(
            'shell',
            'am',
            'start',
            '-a',
            'android.intent.action.VIEW',
            '-d',
            url,
            '-n',
            'com.thestralui.thestraluitestapp/.MainActivity'
          )
        } else {
          await device.openURL({ url })
        }
        await waitFor(id(`native-visual-${family}`))
          .toExist()
          .withTimeout(8000)
        if (states[family]) {
          await settle(250)
          await states[family]()
        }
        // The Android controls pane flashes its scroll thumb on mount. Wait for it
        // to fade completely so its changing opacity cannot affect the Toast baseline.
        if (family === 'Toast' && device.getPlatform() === 'android') {
          await settle(2000)
        } else {
          await settle(states[family] || family === 'Avatar' ? 800 : 500)
        }
        const name = `${family}-${scheme}`
        const destination = join(output, name + '.png')
        if (device.getPlatform() === 'android') {
          // Stream directly to avoid queuing a media scanner broadcast for each file.
          const png = execFileSync(
            'adb',
            ['-s', device.id, 'exec-out', 'screencap', '-p'],
            {
              timeout: 15_000,
              maxBuffer: 16 * 1024 * 1024,
            }
          )
          writeFileSync(destination, png)
        } else {
          await captureIOSFrame(device.id, config, family, destination)
        }
        if (family === 'Menu' || family === 'ContextMenu') {
          if (device.getPlatform() === 'android') await device.pressBack()
          else if (family === 'Menu') await text('Inspect record').tap()
          await settle(350)
        }
      })
    }
  })
}
