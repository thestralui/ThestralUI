import { afterAll, beforeAll, describe, it } from '@jest/globals'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as settle } from 'node:timers/promises'
import { by, device, element, waitFor } from 'detox'
import { runAdb, safeLaunchApp } from '../../e2e/native/utils/detox'
import { schemes } from '../matrix'
import { setAndroidAppearance } from './android'
import { captureIOSFrame } from './iosFrame'
import { wiringCases } from './wiringRoster'

const config = process.env.NATIVE_VISUAL_CONFIG!
const output = join('test-results/native-visual/actual/wiring', config)
const id = (name: string) => element(by.id(name)).atIndex(0)
const android = config === 'android'

// The system home indicator can stall halfway through fading. Re-enter the
// same stationary case if the shared frame check detects this condition.
async function resumeCard() {
  await device.sendToHome()
  await settle(1100)
  execFileSync('xcrun', [
    'simctl',
    'launch',
    device.id,
    'com.thestralui.thestraluitestapp',
  ])
  await settle(2500)
}

for (const scheme of schemes) {
  describe(`Public native controls ${config} ${scheme}`, () => {
    beforeAll(() => {
      if (device.id !== process.env.NATIVE_VISUAL_DEVICE) throw Error('Unexpected device')
      if (android) setAndroidAppearance(device.id, scheme)
      else execFileSync('xcrun', ['simctl', 'ui', device.id, 'appearance', scheme])
      mkdirSync(output, { recursive: true })
    })
    afterAll(async () => {
      await device.terminateApp()
    })

    if (!android && scheme === 'light') {
      it('delivers the released maximum after a fast rightward slider flick', async () => {
        await safeLaunchApp({
          newInstance: true,
          launchArgs: { directUseCase: 'NativeControlsCases', visualCase: 'SliderFlick' },
        })
        await waitFor(id('slider-value-40')).toBeVisible().withTimeout(10000)
        const gesture = process.env.NATIVE_VISUAL_GESTURE
        if (gesture) {
          execFileSync(gesture, [device.id, '188', '437', '0.12', '306'])
        } else {
          await id('slider-value-40').swipe('right', 'fast', 0.74, 0.42, 0.5)
        }
        await waitFor(id('slider-value-100')).toBeVisible().withTimeout(5000)
      })

      it('selects an option and presses a popover action in the native dialog', async () => {
        await safeLaunchApp({
          newInstance: true,
          launchArgs: {
            directUseCase: 'NativeControlsCases',
            visualCase: 'DialogPortals',
          },
        })
        for (const target of [
          'dialog-choose',
          'dialog-pear',
          'dialog-details',
          'dialog-confirm',
        ]) {
          await waitFor(id(target)).toBeVisible().withTimeout(10000)
          await id(target).tap()
        }
        await waitFor(id('dialog-pear-confirmed')).toBeVisible().withTimeout(5000)
      })
    }

    for (const name of wiringCases) {
      // The title-only Android OS Toast and the Android dialog used by Popover
      // have no new iPhone presentation. iOS actions use a system alert.
      if (!android && (name === 'NativeToast' || name === 'NativePopover')) continue
      it(name, async () => {
        await safeLaunchApp({
          newInstance: true,
          launchArgs: { directUseCase: 'NativeControlsCases', visualCase: name },
        })
        await waitFor(id(`native-visual-${config}-${scheme}-reduced-1`))
          .toExist()
          .withTimeout(30000)
        if (android) {
          runAdb(
            'shell',
            'am',
            'start',
            '-a',
            'android.intent.action.VIEW',
            '-d',
            `thestralui-test-app://controls/${name}`,
            '-n',
            'com.thestralui.thestraluitestapp/.MainActivity'
          )
        }
        await waitFor(id(`native-visual-${name}`))
          .toExist()
          .withTimeout(10000)
        if (name === 'NativeSelect') {
          // Backgrounding closes a UIKit menu. Settle the idle window first
          // so any required foreground transition precedes the single tap.
          if (!android) {
            const resting = join(output, `${name}-${scheme}.resting.png`)
            try {
              await captureIOSFrame(device.id, config, name, resting, resumeCard)
            } finally {
              rmSync(resting, { force: true })
            }
          }
          const gesture = !android && process.env.NATIVE_VISUAL_GESTURE
          if (gesture) {
            execFileSync(gesture, [device.id, '201', '437', '0.08', '201'])
          } else {
            await id('color-picker').tap()
          }
          await waitFor(element(by.text('Green')).atIndex(0))
            .toExist()
            .withTimeout(5000)
        }
        await settle(name === 'NativeToast' ? 700 : 1800)
        const frame = join(output, `${name}-${scheme}.png`)
        if (android) {
          writeFileSync(
            frame,
            execFileSync('adb', ['-s', device.id, 'exec-out', 'screencap', '-p'], {
              timeout: 15000,
              maxBuffer: 16 * 1024 * 1024,
            })
          )
        } else {
          await captureIOSFrame(
            device.id,
            config,
            name,
            frame,
            name === 'NativeSelect' ? undefined : resumeCard
          )
          await waitFor(id(`native-visual-${name}`))
            .toExist()
            .withTimeout(5000)
        }
      })
    }
  })
}
