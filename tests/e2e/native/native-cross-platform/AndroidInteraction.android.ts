import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { by, device, element, expect, waitFor } from 'detox'
import { PNG } from 'pngjs'
import { runAdb, safeLaunchApp } from '../utils/detox'
import { checkRipple, keyboardShown, measureRipple } from './interaction'

const id = (name: string) => element(by.id(name))
const screenshot = () =>
  PNG.sync.read(
    execFileSync('adb', ['-s', device.id, 'exec-out', 'screencap', '-p'], {
      maxBuffer: 16 * 1024 * 1024,
    })
  )

test('bounded pressed ripple and Back preserves the dialog draft', async () => {
  assert.match(device.id, /^emulator-\d+$/)
  assert.equal(device.id, process.env.NATIVE_CROSS_PLATFORM_ANDROID_SERIAL)
  assert.match(runAdb('emu', 'avd', 'name'), /^thestralui-/)
  assert.match(
    runAdb('shell', 'cmd', 'overlay', 'list'),
    /\[x\]\s+com\.android\.internal\.systemui\.navbar\.gestural\s*$/m
  )
  await safeLaunchApp({
    newInstance: true,
    launchArgs: { directUseCase: 'NativeCrossPlatformInteraction' },
  })
  await waitFor(id('native-cross-platform-ripple')).toBeVisible().withTimeout(30000)
  const attributes = await id('native-cross-platform-ripple').getAttributes()
  assert('frame' in attributes)
  const frame = attributes.frame
  const point = [
    String(Math.floor(frame.x + frame.width / 2)),
    String(Math.floor(frame.y + frame.height / 2)),
  ]
  // The first focusable control has a keyboard-focus highlight on a fresh AVD.
  // Touch its empty left margin so all three samples are in touchscreen mode.
  assert(frame.x > 0, 'Expected space beside the ripple target')
  runAdb('shell', 'input', 'tap', String(Math.floor(frame.x / 2)), point[1])
  await waitFor(id('native-cross-platform-ripple')).not.toBeFocused().withTimeout(5000)
  await delay(600)
  const before = screenshot()
  runAdb('shell', 'input', 'motionevent', 'DOWN', ...point)
  let held
  try {
    await delay(180)
    held = measureRipple(before, screenshot(), frame)
  } finally {
    runAdb('shell', 'input', 'motionevent', 'UP', ...point)
  }
  await delay(600)
  const after = measureRipple(before, screenshot(), frame)
  checkRipple(held.inside, after.inside, Math.max(held.outside, after.outside))

  await id('native-cross-platform-open-draft').tap()
  await waitFor(id('native-cross-platform-review')).toBeVisible().withTimeout(5000)
  await id('native-cross-platform-review').tap()
  await waitFor(element(by.text('A workspace name is required.')))
    .toBeVisible()
    .withTimeout(5000)
  await waitFor(id('native-cross-platform-draft')).toBeFocused().withTimeout(5000)
  assert(keyboardShown(runAdb('shell', 'dumpsys', 'input_method')), 'IME did not open')
  await id('native-cross-platform-draft').typeText('Release draft')
  await device.pressBack()
  await expect(id('native-cross-platform-draft')).toHaveText('Release draft')
  assert(
    !keyboardShown(runAdb('shell', 'dumpsys', 'input_method')),
    'First Back did not hide IME'
  )
  await device.pressBack()
  await waitFor(id('native-cross-platform-draft')).not.toExist().withTimeout(5000)
  await id('native-cross-platform-open-draft').tap()
  await waitFor(id('native-cross-platform-draft'))
    .toHaveText('Release draft')
    .withTimeout(5000)
})
