import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import {
  closeSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import profile from '../../code/test-app/perf/low-end-profile.json'
import { abi } from './build'
import { save } from './admission'

export type Device = (...args: string[]) => string
export type Hardware = {
  serial: string
  avd: string
  size: string
  density: string
  cores: string
  ramKiB: number
  heap: string
  abi: string
  image: string
  fingerprint: string
  hostGpu: string
  renderer: string
  bootId: string
}
export function verifyHardware(h: Hardware) {
  assert.match(h.serial, /^emulator-\d+$/)
  assert.match(h.avd, /^thestralui-native-timing-budgets-low-end-/)
  assert.equal(h.size, 'Physical size: ' + profile.width + 'x' + profile.height)
  assert.equal(h.density, 'Physical density: ' + profile.density)
  assert.equal(h.cores, '0-' + (profile.cores - 1))
  assert.ok(
    Number.isSafeInteger(h.ramKiB) &&
      h.ramKiB / 1024 >= profile.ramMiB * 0.85 &&
      h.ramKiB / 1024 <= profile.ramMiB,
    'Low-end memory mismatch'
  )
  // API 36 reports a 192m app growth limit on the AVD configured with a 128 MiB VM heap.
  assert.ok(
    /^[1-9]\d*m$/.test(h.heap) && parseInt(h.heap, 10) <= 192,
    'Low-end app heap mismatch'
  )
  assert.ok(['arm64-v8a', 'x86_64'].includes(h.abi))
  assert.equal(h.image, profile.image + ';' + h.abi)
  assert.ok(
    [h.fingerprint, h.hostGpu].every((x) => typeof x === 'string' && x.trim()) &&
      ['host', 'swiftshader_indirect'].includes(h.renderer),
    'Missing calibrated hardware identity'
  )
  assert.match(h.bootId, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/)
}
export function systemOf(h: Hardware) {
  return {
    fingerprint: h.fingerprint,
    hostGpu: h.hostGpu,
    renderer: h.renderer,
    image: h.image,
    abi: h.abi,
    heap: h.heap,
  }
}

export async function withDevice<T>(
  dir: string,
  run: (device: Device, h: Hardware, pid: number) => Promise<T>
) {
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    join(homedir(), 'Library/Android/sdk')
  const home = mkdtempSync(
      join(
        process.env.ANDROID_AVD_HOME || tmpdir(),
        'thestralui-native-timing-budgets-low-end-'
      )
    ),
    name = home.split('/').pop()!
  const consolePort = process.env.NATIVE_TIMING_BUDGETS_EMULATOR_PORT
  if (consolePort) {
    const port = Number(consolePort)
    // Above the 5554-5683 range that Maestro's ADB client scans and the Studio runner sandbox blocks.
    assert(Number.isInteger(port) && port >= 5700 && port <= 5798 && port % 2 === 0)
  }
  const env = {
    ...process.env,
    ANDROID_AVD_HOME: home,
    ANDROID_HOME: sdk,
    ...(consolePort && {
      HOME: home,
      CFFIXED_USER_HOME: home,
      ANDROID_EMULATOR_HOME: home,
    }),
  }
  const adb = join(sdk, 'platform-tools/adb'),
    avd = join(home, name + '.avd'),
    image = profile.image + ';' + abi
  const read = (...args: string[]) =>
    execFileSync(adb, args, {
      env,
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 16 * 1024 * 1024,
    }).trim()
  try {
    assert.ok(
      !read('devices')
        .split('\n')
        .slice(1)
        .some((l) => l.trim()),
      'Another Android device is attached'
    )
    execFileSync(
      join(sdk, 'cmdline-tools/latest/bin/avdmanager'),
      [
        'create',
        'avd',
        '--name',
        name,
        '--device',
        profile.device,
        '--package',
        image,
        '--path',
        avd,
      ],
      { input: 'no\n', env }
    )
    const config = join(avd, 'config.ini'),
      values = {
        'hw.ramSize': profile.ramMiB,
        'hw.cpu.ncore': profile.cores,
        'hw.lcd.width': profile.width,
        'hw.lcd.height': profile.height,
        'hw.lcd.density': profile.density,
        'vm.heapSize': profile.heapMiB,
        'hw.sdCard': 'no',
        'disk.dataPartition.size': '2G',
        showDeviceFrame: 'no',
      }
    writeFileSync(
      config,
      readFileSync(config, 'utf8')
        .split('\n')
        .filter((l) => l && !Object.hasOwn(values, l.split('=')[0].trim()))
        .concat(Object.entries(values).map(([k, v]) => k + '=' + v))
        .join('\n') + '\n'
    )
    const renderer = process.platform === 'darwin' ? 'host' : 'swiftshader_indirect'
    const fd = openSync(join(dir, 'emulator.log'), 'wx')
    const child = spawn(
      join(sdk, 'emulator/emulator'),
      [
        '-avd',
        name,
        ...(consolePort ? ['-ports', consolePort + ',' + (Number(consolePort) + 1)] : []),
        '-lowram',
        '-no-window',
        '-no-audio',
        '-no-snapshot',
        '-no-boot-anim',
        '-gpu',
        renderer,
      ],
      { env, stdio: ['ignore', fd, fd] }
    )
    closeSync(fd)
    const done = new Promise<void>((ok) => {
      child.once('close', () => ok())
      child.once('error', () => ok())
    })
    let ownedSerial: string | undefined
    try {
      let serial: string | undefined
      const deadline = Date.now() + 300000
      while (
        Date.now() < deadline &&
        child.pid &&
        child.exitCode === null &&
        !child.signalCode
      ) {
        const devices = read('devices')
          .split('\n')
          .slice(1)
          .map((l) => l.trim())
          .filter(Boolean)
        assert.ok(devices.length <= 1, 'Another device appeared during boot')
        serial = devices[0]?.match(/^(emulator-\d+)\s+device$/)?.[1]
        if (serial && consolePort)
          assert.equal(serial, 'emulator-' + consolePort, 'Unexpected ADB transport')
        if (
          serial &&
          read('-s', serial, 'emu', 'avd', 'name').split('\n')[0].trim() === name
        ) {
          ownedSerial = serial
          if (read('-s', serial, 'shell', 'getprop', 'sys.boot_completed') === '1') break
        }
        serial = undefined
        await sleep(1000)
      }
      assert.ok(serial && child.pid, 'Dedicated headless AVD did not boot')
      const device: Device = (...args) => read('-s', serial!, ...args)
      const shell = (...args: string[]) => device('shell', ...args)
      const gpu =
        process.platform === 'darwin'
          ? JSON.parse(
              execFileSync('system_profiler', ['SPDisplaysDataType', '-json'], {
                encoding: 'utf8',
              })
            )
              .SPDisplaysDataType.map((d: { sppci_model: string }) => d.sppci_model)
              .join(', ')
          : execFileSync('lscpu', { encoding: 'utf8' }).match(
              /^Model name:\s*(.+)$/m
            )?.[1] + ' (software GPU)'
      const h = {
        serial,
        avd: name,
        size: shell('wm', 'size'),
        density: shell('wm', 'density'),
        cores: shell('cat', '/sys/devices/system/cpu/online'),
        ramKiB: Number(
          shell('cat', '/proc/meminfo').match(/^MemTotal:\s+(\d+) kB$/m)?.[1]
        ),
        heap: shell('getprop', 'dalvik.vm.heapgrowthlimit'),
        abi: shell('getprop', 'ro.product.cpu.abi'),
        image,
        fingerprint: shell('getprop', 'ro.build.fingerprint'),
        hostGpu: gpu,
        renderer,
        bootId: shell('cat', '/proc/sys/kernel/random/boot_id'),
      }
      save(join(dir, 'hardware.json'), h)
      verifyHardware(h)
      shell('wm', 'dismiss-keyguard')
      shell('svc', 'power', 'stayon', 'true')
      return await run(device, h, child.pid)
    } finally {
      try {
        if (
          ownedSerial &&
          child.exitCode === null &&
          !child.signalCode &&
          read('-s', ownedSerial, 'emu', 'avd', 'name').split('\n')[0].trim() === name
        ) {
          console.log(ownedSerial, name, read('-s', ownedSerial, 'emu', 'kill'))
        } else child.kill('SIGTERM')
      } catch (error) {
        console.error('Could not stop the owned AVD via adb', error)
        child.kill('SIGTERM')
      }
      const killer = setTimeout(() => child.kill('SIGKILL'), 10000)
      try {
        await done
      } finally {
        clearTimeout(killer)
      }
    }
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
}
