import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { dimensions } from './config'

const sdk =
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  join(homedir(), 'Library/Android/sdk')
const adb = join(sdk, 'platform-tools/adb')
const avd = 'Pixel_6_API_31'

function consolePort() {
  const port = Number(process.env.NATIVE_VISUAL_ANDROID_PORT || 5584)
  assert.ok(
    Number.isInteger(port) &&
      port >= 5554 &&
      port <= 5682 &&
      port % 2 === 0 &&
      port !== 5560 &&
      port !== 5566,
    'Choose a free, unreserved even Android emulator port'
  )
  return port
}

function checkPort(port: number) {
  return new Promise<void>((resolve, reject) => {
    const socket = createServer()
    socket.once('error', reject)
    socket.listen(port, '127.0.0.1', () => socket.close(() => resolve()))
  })
}

function shellFor(serial: string) {
  assert.equal(serial, `emulator-${consolePort()}`, 'Unexpected Android device')
  return (...args: string[]) =>
    execFileSync(adb, ['-s', serial, 'shell', ...args], {
      timeout: 15_000,
      encoding: 'utf8',
    }).trim()
}

export function setAndroidAppearance(serial: string, scheme: 'light' | 'dark') {
  const shell = shellFor(serial)
  const night = scheme === 'dark' ? 'yes' : 'no'
  shell('cmd', 'uimode', 'night', night)
  assert.equal(shell('cmd', 'uimode', 'night'), 'Night mode: ' + night)

  // SystemUI can restart on a night mode change. Reapply the complete demo state.
  shell('settings', 'put', 'global', 'sysui_demo_allowed', '1')
  const demo = (command: string, options: Record<string, string> = {}) =>
    shell(
      'am',
      'broadcast',
      '--receiver-foreground',
      '-a',
      'com.android.systemui.demo',
      '-e',
      'command',
      command,
      ...Object.entries(options).flatMap(([key, value]) => ['-e', key, value])
    )
  demo('exit')
  demo('enter')
  demo('notifications', { visible: 'false' })
  demo('network', { mobile: 'hide', nosim: 'hide' })
  // Even with a fixed signal level the Wi-Fi activity indicators can shift its icon.
  demo('network', { wifi: 'hide' })
  demo('clock', { hhmm: '0941' })
  // As in Detox's demo-mode setup, put the battery last to avoid the charge animation.
  demo('battery', { level: '100', plugged: 'false' })
}

export async function withAndroid(run: (serial: string) => Promise<void>) {
  const port = consolePort()
  const serial = `emulator-${port}`
  const devices = execFileSync(adb, ['devices'], { encoding: 'utf8', timeout: 15_000 })
  assert.ok(!devices.split(/\s+/).includes(serial), `${serial} is already in use`)
  await Promise.all([checkPort(port), checkPort(port + 1)])
  // Cold boot into a disposable overlay so even a failed run leaves the AVD unchanged.
  const child = spawn(
    join(sdk, 'emulator/emulator'),
    [
      '-avd',
      avd,
      '-port',
      String(port),
      '-read-only',
      '-no-snapshot',
      '-no-window',
      '-no-boot-anim',
      '-no-audio',
      '-no-metrics',
      '-gpu',
      'host',
      '-cores',
      '2',
      '-camera-back',
      'none',
      '-camera-front',
      'none',
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] }
  )
  const stopped = new Promise<void>((resolve) => {
    child.once('close', () => resolve())
    child.once('error', () => resolve())
  })
  // Always stop by child PID. A new process could reuse the serial after a crash.
  const running = () => child.pid && child.exitCode === null && !child.signalCode
  const forceStop = () => {
    if (running()) child.kill('SIGKILL')
  }
  process.on('exit', forceStop)
  try {
    const deadline = Date.now() + 180_000
    while (true) {
      assert.ok(running(), `${avd} exited before booting`)
      assert.ok(Date.now() < deadline, `Timed out booting ${avd}`)
      const boot = spawnSync(
        adb,
        ['-s', serial, 'shell', 'getprop', 'sys.boot_completed'],
        {
          encoding: 'utf8',
          timeout: 3000,
        }
      )
      if (boot.status === 0 && boot.stdout.trim() === '1') break
      await delay(1000)
    }
    const name = execFileSync(adb, ['-s', serial, 'emu', 'avd', 'name'], {
      encoding: 'utf8',
      timeout: 5000,
    })
    assert.equal(name.split(/\r?\n/)[0], avd)
    const shell = shellFor(serial)
    const { width, height } = dimensions.android
    assert.equal(shell('getprop', 'ro.build.version.sdk'), '31')
    assert.equal(shell('wm', 'size'), `Physical size: ${width}x${height}`)
    assert.equal(shell('wm', 'density'), 'Physical density: 420')
    // A read-only boot still inherits the user's navigation mode and bottom inset.
    if (shell('settings', 'get', 'secure', 'navigation_mode') !== '0') {
      shell(
        'cmd',
        'overlay',
        'enable-exclusive',
        '--category',
        'com.android.internal.systemui.navbar.threebutton'
      )
      assert.equal(shell('settings', 'get', 'secure', 'navigation_mode'), '0')
    }
    // The first Wi-Fi association after cold boot can reinsert the icon after
    // SystemUI has already accepted the demo broadcast. Only this read-only
    // emulator is affected. Metro and Detox use adb reverse over loopback.
    shell('svc', 'wifi', 'disable')
    shell('settings', 'put', 'secure', 'icon_blacklist', 'wifi')
    shell('svc', 'power', 'stayon', 'true')
    shell('settings', 'put', 'system', 'screen_off_timeout', '1800000')
    shell('wm', 'dismiss-keyguard')
    for (const key of [
      'show_touches',
      'pointer_location',
      'accelerometer_rotation',
      'user_rotation',
    ]) {
      shell('settings', 'put', 'system', key, '0')
    }
    shell('settings', 'put', 'system', 'font_scale', '1.0')
    for (const key of [
      'window_animation_scale',
      'transition_animation_scale',
      'animator_duration_scale',
    ]) {
      shell('settings', 'put', 'global', key, '0')
    }
    await run(serial)
    assert.ok(running(), `${avd} exited during capture`)
  } finally {
    if (running()) child.kill('SIGTERM')
    const timeout = setTimeout(forceStop, 10_000)
    await stopped
    clearTimeout(timeout)
    process.off('exit', forceStop)
  }
}
