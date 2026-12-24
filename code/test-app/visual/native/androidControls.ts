import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as settle } from 'node:timers/promises'
import { promisify } from 'node:util'
import { PNG } from 'pngjs'
import { schemes } from '../matrix'
import { setAndroidAppearance } from './android'
import { androidBuildTools } from './androidHost'
import { nativeCases, type NativeCase } from './roster'
import { wiringCases, type WiringCase } from './wiringRoster'

type CaptureCase = NativeCase | WiringCase
const run = promisify(execFile)
const gestures: Partial<Record<CaptureCase, 'tap' | 'hold'>> = {
  NativeSelect: 'tap',
  PullDownButton: 'tap',
  PopUpButton: 'tap',
  ContextMenu: 'hold',
  EditMenu: 'hold',
  SelectableText: 'hold',
  Alert: 'tap',
  AlertTextField: 'tap',
  ActionSheet: 'tap',
  ShareSheet: 'tap',
  SystemPickerMenu: 'tap',
  SystemDatePicker: 'tap',
  SystemTimePicker: 'tap',
  SystemColorPicker: 'tap',
}

async function until(ready: () => Promise<boolean>, description: string) {
  const deadline = Date.now() + 12000
  do {
    if (await ready()) return
    await settle(120)
  } while (Date.now() < deadline)
  throw Error('Timed out waiting for ' + description)
}

// On the Pixel 6 API 31 the cursor blinks on and off without fading. Sample
// its five solid pixels above the hint text, between two field pixels. Keep
// the complete original frame once the native cursor is visible.
export function androidCaretVisible(
  field: 'AlertTextField' | 'NavigationSearchField',
  frame: PNG
) {
  const [x, y] = field === 'AlertTextField' ? [198, 773] : [128, 140]
  const pixel = (dx: number) => frame.data.readUInt32BE((y * frame.width + x + dx) * 4)
  const caret = pixel(0)
  return (
    pixel(-3) === pixel(3) &&
    pixel(-3) !== caret &&
    [-2, -1, 1, 2].every((dx) => pixel(dx) === caret)
  )
}

// Called only inside withAndroid, on its disposable Pixel 6 API 31 overlay.
export async function captureAndroidControls(
  serial: string,
  apk: string,
  controls: readonly NativeCase[] | 'wiring' = nativeCases
) {
  const wiring = controls === 'wiring'
  const rows = wiring ? wiringCases : controls
  const output = `test-results/native-visual/actual/${wiring ? 'wiring' : 'native'}/android`
  const tools = androidBuildTools()
  const adbPath = join(tools, '../../platform-tools/adb')
  const { stdout } = await run(join(tools, 'aapt'), ['dump', 'badging', apk])
  const app = /^package: name='([\w.]+)'/m.exec(stdout)?.[1]
  const activity = /^launchable-activity: name='([\w.]+)'/m.exec(stdout)?.[1]
  assert(app && activity, 'Expected a launchable Android APK')
  assert.equal(app, 'com.thestralui.thestraluitestapp', 'Use the ThestralUI test app')
  const target = app + '/' + activity
  const visualLaunch = ['-n', target, '--ez', 'thestraluiNativeVisual', 'true']
  const adb = async (...args: string[]) =>
    (
      await run(adbPath, ['-s', serial, ...args], {
        timeout: 30000,
        maxBuffer: 8 * 1024 * 1024,
      })
    ).stdout.trim()
  const shell = (...args: string[]) => adb('shell', ...args)
  const back = () => shell('input', 'keyevent', 'KEYCODE_BACK')
  const showControl = (name: CaptureCase | 'DialogPortals' | '') =>
    shell(
      'am',
      'start',
      '-a',
      'android.intent.action.VIEW',
      '-d',
      `thestralui-test-app://controls/${name}`,
      ...visualLaunch
    )
  const focus = async (name?: CaptureCase) => {
    const windows = await shell('dumpsys', 'window')
    const current = /mCurrentFocus=Window\{(\w+) u0 ([^}]+)\}/.exec(windows)
    if (name === 'ShareSheet')
      return current && /Chooser|Resolver/.test(current[2]) ? current[1] : undefined
    if (name === 'NativeSelect' && current?.[2] === target) return undefined
    if (
      current &&
      name &&
      [
        'PullDownButton',
        'PopUpButton',
        'ContextMenu',
        'EditMenu',
        'SelectableText',
        'NativeSelect',
      ].includes(name) &&
      current[2].startsWith('PopupWindow:')
    )
      return current[1]
    if (current && current[2] !== target)
      throw Error('Unexpected foreground window: ' + current[2])
    return current?.[1]
  }
  const keyboard = async () =>
    (await shell('dumpsys', 'input_method')).includes('mInputShown=true')

  const screenshot = async (directory: string, label: string, name: CaptureCase) => {
    mkdirSync(directory, { recursive: true })
    await until(async () => {
      const { stdout: image } = await run(
        adbPath,
        ['-s', serial, 'exec-out', 'screencap', '-p'],
        {
          encoding: 'buffer',
          timeout: 15000,
          maxBuffer: 16 * 1024 * 1024,
        }
      )
      if (
        (name === 'AlertTextField' || name === 'NavigationSearchField') &&
        !androidCaretVisible(name, PNG.sync.read(image))
      ) {
        const rejected = 'test-results/native-visual/rejected/android'
        mkdirSync(rejected, { recursive: true })
        const file = join(rejected, `${label}-${Date.now()}.png`)
        writeFileSync(file, image)
        console.log('Waiting for the visible Android caret, saved off-phase frame', file)
        return false
      }
      writeFileSync(join(directory, label + '.png'), image)
      return true
    }, label + ' screenshot with visible caret')
  }

  for (const scheme of schemes) {
    // Checks the serial, including reserved ports, before the first adb command.
    setAndroidAppearance(serial, scheme)
    if (scheme === schemes[0]) {
      // A cold read-only boot may inherit a release-signed copy of this same app.
      try {
        await adb('install', '-r', apk)
      } catch (error) {
        if (!String(error).includes('INSTALL_FAILED_UPDATE_INCOMPATIBLE')) throw error
        await adb('uninstall', app)
        await adb('install', apk)
      }
      await shell('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1')
    }
    await shell('am', 'force-stop', app)
    try {
      await shell('am', 'start', '-W', ...visualLaunch)
      const marker = `native-visual-android-${scheme}-reduced-1`
      await until(
        async () =>
          (await adb('exec-out', 'uiautomator', 'dump', '/dev/tty')).includes(
            `resource-id="${marker}"`
          ),
        marker
      )
      const pid = await shell('pidof', '-s', app)
      assert(/^\d+$/.test(pid), 'Android app did not start')
      const baseWindow = await focus()
      assert(baseWindow, 'No focused Android activity')
      if (wiring && scheme === 'light') {
        await showControl('DialogPortals')
        await until(async () => (await focus()) !== baseWindow, 'native dialog')
        for (const id of [
          'dialog-choose',
          'dialog-pear',
          'dialog-details',
          'dialog-confirm',
          'dialog-pear-confirmed',
        ]) {
          await until(async () => {
            const tree = await adb('exec-out', 'uiautomator', 'dump', '/dev/tty')
            const node = tree
              .split('<node ')
              .find((part) => part.includes(`resource-id="${id}"`))
            const bounds = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)
            if (!bounds) return false
            const [, l, t, r, b] = bounds.map(Number)
            if (r <= l || b <= t) return false
            if (id !== 'dialog-pear-confirmed') {
              await shell(
                'input',
                'tap',
                String(Math.round((l + r) / 2)),
                String(Math.round((t + b) / 2))
              )
            }
            return true
          }, id)
        }
        console.info('Select and Popover actions reached the native dialog')
        await showControl('')
        await until(async () => (await focus()) === baseWindow, 'native dialog dismissal')
      }
      for (const name of rows) {
        const label = `${name}-${scheme}`
        console.log('Android native ' + label)
        await showControl(name)
        await until(async () => {
          const logs = await adb('logcat', '-d', '--pid=' + pid, '-s', 'ReactNativeJS:I')
          return logs
            .split('\n')
            .some((line) => line.trimEnd().endsWith('native-visual-mounted-' + name))
        }, label)
        const gesture = gestures[name]
        if (gesture) {
          await settle(name === 'NativeSelect' ? 450 : 250)
          if (gesture === 'hold') {
            // Hold the context trigger 28dp from its leading edge. Hold text
            // itself for TextView word selection and the floating edit menu.
            const x =
              name === 'ContextMenu' ? '299' : name === 'SelectableText' ? '495' : '540'
            await shell('input', 'swipe', x, '1200', x, '1200', '850')
          } else {
            await shell('input', 'tap', '540', '1200')
          }
        }
        const selection = name === 'SelectableText' || name === 'EditMenu'
        const dialog = name === 'NativeDialog' || name === 'NativePopover'
        const panel = dialog || (gesture && !selection) || name.startsWith('Sheet')
        if (name === 'SwipeActionRow') {
          // The platform sample also records the row at rest. Keep this outside
          // the baseline set so the regression case always exercises the reveal.
          await settle(380)
          await screenshot('test-results/native-visual/resting/android', label, name)
          // Hold an actual touch partway through the gesture. A complete swipe
          // releases the row, which may dismiss it before the screenshot.
          for (const [action, x] of [
            // SwipeDismissBehavior consumes the first move to start dragging.
            // The remaining 300 physical pixels match ItemTouchHelper.
            ['DOWN', '915'],
            ['MOVE', '860'],
            ['MOVE', '560'],
          ]) {
            await shell('input', 'motionevent', action, x, '1200')
          }
        }
        const editor =
          name === 'AlertTextField' ||
          name === 'NavigationSearchField' ||
          name === 'TextFieldFocused'
        if (wiring) await settle(name === 'NativeToast' ? 700 : 1650)
        else
          await settle(
            panel ||
              editor ||
              gesture ||
              name.startsWith('Navigation') ||
              name === 'WebView'
              ? 750
              : 380
          )
        // Native dialogs and Material sheets create a new focused window in this activity.
        await until(async () => {
          const window = await focus(name)
          return (
            !!window &&
            (selection || (panel ? window !== baseWindow : window === baseWindow))
          )
        }, label + ' window')
        if (name === 'ShareSheet') {
          // ChooserActivity can have focus while its first row still shows
          // empty placeholders. Wait for the Pixel's four resolved targets.
          await until(async () => {
            const tree = await adb('exec-out', 'uiautomator', 'dump', '/dev/tty')
            const targets = tree.match(
              /<node\b(?=[^>]*\btext="[^"]+")(?=[^>]*\bresource-id="android:id\/text1")/g
            )
            return (targets?.length ?? 0) >= 4
          }, label + ' share targets')
        }
        if (editor) {
          await until(keyboard, label + ' keyboard')
          await settle(440)
        }
        await screenshot(output, label, name)
        if (editor) {
          await back()
          await until(async () => !(await keyboard()), label + ' keyboard dismissal')
        }
        if (name === 'SwipeActionRow') {
          await shell('input', 'motionevent', 'MOVE', '915', '1200')
          await shell('input', 'motionevent', 'UP', '915', '1200')
        }
        if (panel || selection) {
          // The public dialog fixtures are controlled open. Unmount them
          // through the same link handler before checking the activity window.
          if (dialog) await showControl('')
          else await back()
          await until(async () => {
            const window = await shell('dumpsys', 'window')
            return window.includes(
              'mCurrentFocus=Window{' + baseWindow + ' u0 ' + target + '}'
            )
          }, label + ' dismissal')
        }
      }
    } finally {
      await shell('am', 'force-stop', app)
    }
  }
}
