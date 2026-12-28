import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as settle } from 'node:timers/promises'
import { by, device, element, waitFor } from 'detox'
import { runAdb, safeLaunchApp } from '../../e2e/native/utils/detox'
import {
  cardWidth,
  componentExamples,
} from '../../../apps/harness/src/usecases/nativeComponentNames'
import { schemes } from '../matrix'
import { setAndroidAppearance } from './android'
import { captureIOSFrame } from './iosFrame'

const config = process.env.NATIVE_VISUAL_CONFIG!
const output = join('test-results/native-visual/actual/components', config)
const id = (name: string | RegExp) => element(by.id(name)).atIndex(0)
async function bounds(name: string) {
  await waitFor(id(name)).toExist().withTimeout(10000)
  const attrs = await id(name).getAttributes()
  if ('elements' in attrs) throw Error('Ambiguous bounds for ' + name)
  return attrs.frame
}

async function launch(scheme: string) {
  await safeLaunchApp({
    newInstance: true,
    launchArgs: {
      directUseCase: 'NativeControlsCases',
      thestraluiNativeVisual: true,
    },
  })
  await waitFor(id(`native-visual-${config}-${scheme}-reduced-1`))
    .toExist()
    .withTimeout(60000)
}

async function show(name: string, scheme: string) {
  const url = 'thestralui-test-app://controls/' + name
  const ios = device.getPlatform() === 'ios'
  if (ios) await device.openURL({ url })
  else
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
  await waitFor(id(`component-${name}-${scheme}`))
    .toExist()
    .withTimeout(10000)
  await settle(500)
}

const textRows = ['Accordion', 'Collapsible', 'ListItem'] as const
const regularHeight = new Map<string, number>()

for (const scheme of schemes) {
  describe(`${config} component controls ${scheme}`, () => {
    beforeAll(async () => {
      if (device.id !== process.env.NATIVE_VISUAL_DEVICE) throw Error('Unexpected device')
      if (device.getPlatform() === 'ios') {
        execFileSync('xcrun', ['simctl', 'ui', device.id, 'appearance', scheme])
      } else {
        setAndroidAppearance(device.id, scheme)
      }
      mkdirSync(output, { recursive: true })
      await launch(scheme)
    })
    afterAll(async () => {
      await device.terminateApp()
    })
    for (const name of componentExamples) {
      it(name, async () => {
        const ios = device.getPlatform() === 'ios'
        await show(name, scheme)
        const card = await bounds('container-' + name)
        const control = await bounds('control-' + name)
        // The standard Pixel 6 profile uses 420 dpi. iOS reports points.
        const expected = cardWidth(name) * (ios ? 1 : 420 / 160)
        expect(Math.abs(card.width - expected)).toBeLessThanOrEqual(1)
        expect(control.width).toBeGreaterThan(0)
        expect(control.x).toBeGreaterThanOrEqual(card.x - 0.5)
        expect(control.x + control.width).toBeLessThanOrEqual(card.x + card.width + 0.5)
        expect(control.height).toBeGreaterThan(0)
        expect(control.y).toBeGreaterThanOrEqual(card.y - 0.5)
        expect(control.y + control.height).toBeLessThanOrEqual(card.y + card.height + 0.5)
        if (textRows.some((row) => row === name)) regularHeight.set(name, card.height)
        if (name.includes('Progress')) expect(control.width).toBe(card.width)
        if (name === 'Tooltip' && !ios) {
          // Android anchors the popup to the exact pointer location. Use
          // the center of the measured target, as in the standalone app.
          const x = String(Math.floor(control.x + control.width / 2))
          const y = String(Math.floor(control.y + control.height / 2))
          runAdb('shell', 'input', 'swipe', x, y, x, y, '680')
          await settle(120)
        }
        const frame = join(output, name + '-' + scheme + '.png')
        if (ios) {
          let resumed = false
          await captureIOSFrame(device.id, config, name, frame, async () => {
            // If foregrounding leaves the home indicator partially faded,
            // recreate the same scene and check its layout again. The frame
            // still has to pass the original readiness and pixel checks.
            if (resumed) {
              await launch(scheme)
              await show(name, scheme)
              expect(await bounds('container-' + name)).toEqual(card)
              expect(await bounds('control-' + name)).toEqual(control)
              return
            }
            resumed = true
            await device.sendToHome()
            await settle(1100)
            execFileSync('xcrun', [
              'simctl',
              'launch',
              device.id,
              'com.thestralui.thestraluitestapp',
            ])
            await waitFor(id(`component-${name}-${scheme}`))
              .toExist()
              .withTimeout(5000)
            await settle(2500)
          })
        } else
          writeFileSync(
            frame,
            execFileSync('adb', ['-s', device.id, 'exec-out', 'screencap', '-p'], {
              timeout: 15000,
              maxBuffer: 16 * 1024 * 1024,
            })
          )
        if (name === 'Tooltip' && !ios) {
          await waitFor(id('tooltip-presses-0')).toExist().withTimeout(2000)
          await id('control-Tooltip').tap()
          await waitFor(id('tooltip-presses-1')).toExist().withTimeout(4000)
        }
        if (name === 'Accordion' || name === 'Collapsible') {
          await id('control-' + name).tap()
          await waitFor(id('details-body')).toBeVisible().withTimeout(4000)
        }
        if (name === 'Tabs') {
          await id('control-Tabs').tap({ x: 120, y: 16 })
          await waitFor(id('second-body')).toBeVisible().withTimeout(4000)
        }
        if (name === 'Card' && !ios) {
          const child = await bounds('card-child')
          expect(child.width).toBeGreaterThan(0)
          expect(child.width).toBeLessThanOrEqual(card.width)
        }
      })
    }

    it('applies frame props and padding to each native control', async () => {
      await show('Layout', scheme)
      const card = await bounds('layout-card')
      const scale = device.getPlatform() === 'ios' ? 1 : 420 / 160
      expect(Math.abs(card.width - 160 * scale)).toBeLessThanOrEqual(1)
      for (const name of ['Progress', 'ListItem', 'Tabs']) {
        const child = await bounds('layout-' + name)
        // maxWidth clamps width to 128. The OS child is inset by 4 on
        // either side and starts after the 8 point horizontal margin.
        expect(Math.abs(child.x - card.x - 12 * scale)).toBeLessThanOrEqual(1)
        expect(Math.abs(child.width - 120 * scale)).toBeLessThanOrEqual(1)
        const flex = await bounds('flex-' + name)
        expect(Math.abs(flex.x - card.x - 40 * scale)).toBeLessThanOrEqual(1)
        expect(Math.abs(flex.width - 120 * scale)).toBeLessThanOrEqual(1)
      }
      const before = await bounds('separator-before')
      const label = await bounds('separator-label')
      const after = await bounds('separator-after')
      expect(Math.abs(before.x - card.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(before.width - 60 * scale)).toBeLessThanOrEqual(1)
      expect(Math.abs(before.x + before.width - label.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(label.width - 40 * scale)).toBeLessThanOrEqual(1)
      expect(Math.abs(label.x + label.width - after.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(after.width - 60 * scale)).toBeLessThanOrEqual(1)
      expect(Math.abs(after.x + after.width - card.x - card.width)).toBeLessThanOrEqual(1)
    })
  })
}

it('grows disclosure and list rows at maximum accessibility text size', async () => {
  const ios = device.getPlatform() === 'ios'
  function fontScale(large: boolean) {
    if (ios) {
      const args = ['simctl', 'ui', device.id, 'content_size']
      const size = large ? 'accessibility-extra-extra-extra-large' : 'large'
      execFileSync('xcrun', [...args, size])
      expect(execFileSync('xcrun', args, { encoding: 'utf8' }).trim()).toBe(size)
    } else {
      const size = large ? '2.0' : '1.0'
      runAdb('shell', 'settings', 'put', 'system', 'font_scale', size)
      expect(Number(runAdb('shell', 'settings', 'get', 'system', 'font_scale'))).toBe(
        Number(size)
      )
    }
  }
  try {
    fontScale(true)
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'NativeControlsCases', thestraluiNativeVisual: true },
    })
    await waitFor(id(new RegExp(`^native-visual-${config}-dark-reduced-[2-9].*$`)))
      .toExist()
      .withTimeout(60000)
    for (const name of textRows) {
      await show(name, 'dark')
      const card = await bounds('container-' + name)
      const row = await bounds('control-' + name)
      const regular = regularHeight.get(name)!
      console.log(
        `${name} height at default and maximum size: ${regular}, ${card.height}`
      )
      expect(card.height).toBeGreaterThan(regular)
      expect(row.y + row.height).toBeLessThanOrEqual(card.y + card.height + 1)
      expect(row.x + row.width).toBeLessThanOrEqual(card.x + card.width + 1)
    }
  } finally {
    await device.terminateApp()
    fontScale(false)
  }
})
