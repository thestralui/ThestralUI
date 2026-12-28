import { afterAll, beforeAll, describe, it } from '@jest/globals'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as settle } from 'node:timers/promises'
import { by, device, element, waitFor } from 'detox'
import { PNG } from 'pngjs'
import { safeLaunchApp } from '../../e2e/native/utils/detox'
import { schemes } from '../matrix'
import { captureIOSFrame } from './iosFrame'
import { nativeCases, popupWithStatusBar, type NativeCase } from './roster'

const config = process.env.NATIVE_VISUAL_CONFIG!
const requested = process.env.NATIVE_VISUAL_ROWS?.split(',')
const controls = nativeCases.filter((name) => !requested || requested.includes(name))
const output = join('test-results/native-visual/actual/native', config)
const statusBarOutput = join('test-results/native-visual', 'explicit-status-bar')

// Full decoded RGBA frames from 30 launches of a plain UIButton in a bare
// React Native app with a light-content status bar on iPhone 17, iOS 26.2.
// Only these two exact images qualify, and only for the explicit-style case.
const statusBarFrames = new Set([
  'ff6340f63521d374bc66e36bf11d12f666ebc109dfd502a9b2f6e5a9116560e0',
  'd276d797085efd7fabe1baaae936bbb4a8de4cdbfab3c60c98660204ab6f4cae',
])

const id = (value: string) => element(by.id(value)).atIndex(0)
const text = (value: string) => element(by.text(value)).atIndex(0)
// The reference opens each centered menu with a physical tap. A synthesized
// tap can leave the glass rim in a different highlighted state.
async function tapMenu(target: string, seconds: number) {
  const gesture = process.env.NATIVE_VISUAL_GESTURE
  if (!gesture) return id(target).tap()
  await waitFor(id(target)).toBeVisible().withTimeout(5000)
  execFileSync(gesture, [device.id, '201', '437', String(seconds), '201'])
}
const tapTrigger = () => tapMenu('trigger', 0.1)
const hold = () => id('trigger').longPress(1300)
const show = () => id('present').tap()
const tapPicker = () => id('native-input').tap()
const states: Partial<Record<NativeCase, () => Promise<void>>> = {
  PullDownButton: tapTrigger,
  PopUpButton: tapTrigger,
  ContextMenu: hold,
  EditMenu: async () => {
    // Long pressing the text itself can open React Native's Copy-only menu.
    // Hold the padding and check for the app action in UIEditMenuInteraction.
    const gesture = process.env.NATIVE_VISUAL_GESTURE
    if (gesture) {
      await waitFor(id('trigger')).toBeVisible().withTimeout(5000)
      execFileSync(gesture, [device.id, '105', '437', '1.3', '105'])
    } else {
      await id('trigger').longPress({ x: 24, y: 40 }, 1300)
    }
    await waitFor(text('View details')).toExist().withTimeout(4000)
  },
  SelectableText: () => id('selectable').longPress(1150),
  Alert: show,
  AlertTextField: async () => {
    await show()
    await settle(700)
    await waitFor(id('trip-title')).toExist().withTimeout(4000)
  },
  ActionSheet: show,
  ShareSheet: show,
  SystemPickerMenu: () => tapMenu('native-input', 0.08),
  // UIDatePicker right-aligns the time within the space reserved for both fields.
  SystemTimePicker: () => id('native-input-target').tap({ x: 224, y: 22 }),
  SystemDatePicker: async () => {
    await waitFor(id('native-input-target')).toBeVisible().withTimeout(5000)
    const gesture = process.env.NATIVE_VISUAL_GESTURE
    if (gesture) {
      // A physical tap at the reference's screen coordinate keeps UIKit in
      // charge of the compact picker's anchor and popover.
      execFileSync(gesture, [device.id, '224', '449', '0.08', '224'])
    } else {
      await id('native-input-target').tap({ x: 200, y: 34 })
    }
  },
  SystemColorPicker: tapPicker,
  SwipeActionRow: () =>
    element(by.type('UICollectionView')).atIndex(0).swipe('left', 'slow', 0.35),
  NavigationSearchField: async () => {
    const search = element(by.type('UISearchBar')).atIndex(0)
    await waitFor(search).toBeVisible().withTimeout(5000)
    // The reference activates search on presentation. A second tap on the
    // focused field opens UIKit's editing menu over the first row.
    const field = element(by.type('UISearchTextField')).atIndex(0)
    try {
      await waitFor(field).toBeFocused().withTimeout(1200)
    } catch {
      // A collapsing compatibility header may defer the initial focus request.
      await search.tap()
      await waitFor(field).toBeFocused().withTimeout(5000)
    }
  },
}
// Match the reference capture's settle intervals once the interaction finishes.
const presentationDelay: Partial<Record<NativeCase, number>> = {
  SystemColorPicker: 2600,
  Map: 4500,
  LivePhoto: 2300,
  ShareSheet: 2300,
  NavigationToolbar: 2600,
  NavigationSearchField: 2100,
  AlertTextField: 3500,
}

function settleDuration(name: NativeCase) {
  if (presentationDelay[name]) return presentationDelay[name]
  if (name.startsWith('Glass')) return 2400
  return 2000
}

async function settleMaterial() {
  // On launch the compositor can keep part of the original glass shadow
  // even after several idle seconds. As in the UIKit fixture, resume the
  // same stationary view so the compositor redraws the entire window.
  await settle(2500)
  await device.sendToHome()
  await settle(1100)
  // Use the same foreground request as the reference. Leave the app idle
  // through the capture, then verify that the original case is still open.
  execFileSync('xcrun', [
    'simctl',
    'launch',
    device.id,
    'com.thestralui.thestraluitestapp',
  ])
  await settle(2500)
}

for (const scheme of schemes) {
  describe(`${config} ${scheme}`, () => {
    beforeAll(() => {
      if (
        device.id !== process.env.NATIVE_VISUAL_DEVICE ||
        device.getPlatform() !== 'ios'
      )
        throw Error('Unexpected device')
      execFileSync('xcrun', ['simctl', 'ui', device.id, 'appearance', scheme])
      mkdirSync(output, { recursive: true })
    })
    afterAll(async () => {
      await device.terminateApp()
    })
    const cases: (NativeCase | typeof popupWithStatusBar)[] = [...controls]
    if (config === 'ios-glass' && scheme === 'dark' && controls.includes('PopUpButton'))
      cases.push(popupWithStatusBar)
    for (const visualCase of cases) {
      const explicitStatusBar = visualCase === popupWithStatusBar
      const name = explicitStatusBar ? 'PopUpButton' : visualCase
      it(visualCase, async () => {
        // Each reference is a first presentation. A previous controller can
        // change how UIKit samples content under glass even at the same offset.
        await safeLaunchApp({
          newInstance: true,
          launchArgs: { directUseCase: 'NativeControlsCases', visualCase },
        })
        await waitFor(id(`native-visual-${config}-${scheme}-reduced-1`))
          .toExist()
          .withTimeout(15000)
        await waitFor(id(`native-visual-${visualCase}`))
          .toExist()
          .withTimeout(5000)
        if (name.startsWith('Glass'))
          await waitFor(id('material-ready')).toExist().withTimeout(5000)
        if (name === 'LivePhoto')
          await waitFor(id('photo-ready')).toExist().withTimeout(5000)
        if (states[name]) {
          await settle(name.startsWith('System') ? 1000 : name === 'EditMenu' ? 800 : 350)
          await states[name]()
        }
        // Compositing glass and the toolbar shadow can outlast the layout callback,
        // even with Reduce Motion. Wait for the final material tint.
        const resume =
          config === 'ios-glass' &&
          (name === 'Glass' || name === 'NavigationHeaderCircle')
            ? settleMaterial
            : undefined
        if (resume) await resume()
        else await settle(settleDuration(name))
        const folder = explicitStatusBar ? statusBarOutput : output
        if (explicitStatusBar) mkdirSync(folder, { recursive: true })
        const frame = join(folder, `${visualCase}-${scheme}.png`)
        await captureIOSFrame(device.id, config, name, frame, resume)
        if (explicitStatusBar) {
          const pixels = PNG.sync.read(readFileSync(frame)).data
          const digest = createHash('sha256').update(pixels).digest('hex')
          if (!statusBarFrames.has(digest))
            throw Error(`Unexpected explicit status bar frame ${frame} (${digest})`)
        }
        if (resume)
          await waitFor(id(`native-visual-${name}`))
            .toExist()
            .withTimeout(5000)
        if (name === 'Alert' || name === 'AlertTextField' || name === 'ActionSheet') {
          await text(name === 'ActionSheet' ? 'Duplicate' : 'Cancel').tap()
          await settle(450)
        } else if (
          name === 'SystemPickerMenu' ||
          name === 'PopUpButton' ||
          name === 'PullDownButton' ||
          name === 'ContextMenu'
        ) {
          await text(
            name === 'SystemPickerMenu'
              ? 'Morning'
              : name === 'PopUpButton'
                ? 'Walking'
                : 'View details'
          ).tap()
          await settle(400)
        }
      })
    }
  })
}
