import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import {
  closeSync,
  existsSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createConnection, createServer } from 'node:net'
import { homedir } from 'node:os'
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
export function verifyHardware(
  h: Hardware,
  kind: 'low-end' | 'physical-low-end' = 'low-end'
) {
  assert.match(h.bootId, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/)
  if (kind === 'physical-low-end') {
    assertPhoneSerial(h.serial)
    assert.equal(h.avd, kind)
    assert.equal(h.renderer, 'physical')
    assert.ok(h.fingerprint && h.abi && h.ramKiB > 0 && h.cores && h.size && h.density)
    return
  }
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

// ADB's read-only host:devices request does not start a server or restart a
// teammate's server if it happens to be a different platform-tools version.
export function inventory(port: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: '127.0.0.1', port })
    let response = ''
    socket.setTimeout(3000, () => socket.destroy(Error('ADB inventory timed out')))
    socket.on('connect', () => socket.write('000chost:devices'))
    socket.on('error', (e: NodeJS.ErrnoException) =>
      e.code === 'ECONNREFUSED' ? resolve('') : reject(e)
    )
    socket.on('data', (chunk) => {
      response += chunk.toString()
      if (response.length < 8) return
      if (!/^OKAY[\da-f]{4}/i.test(response))
        return socket.destroy(Error('Invalid ADB inventory on port ' + port))
      if (response.length >= 8 + parseInt(response.slice(4, 8), 16)) {
        resolve(response.slice(8))
        socket.destroy()
      }
    })
    socket.on('end', () => reject(Error('Incomplete ADB inventory on port ' + port)))
  })
}

function canBind(port: number): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const socket = createServer()
    socket.once('error', (e: NodeJS.ErrnoException) =>
      e.code === 'EADDRINUSE' ? resolve(false) : reject(e)
    )
    socket.listen(port, '127.0.0.1', () => socket.close(() => resolve(true)))
  })
}

// Remain above the range scanned by Maestro. Reserve a free console/adb pair,
// including transports listed as offline, before the emulator touches either.
export async function chooseConsolePort(
  inventories: string[],
  consolePort?: string,
  free = canBind
) {
  if (consolePort) {
    const port = Number(consolePort)
    assert(Number.isInteger(port) && port >= 5700 && port <= 5798 && port % 2 === 0)
    assert.equal(String(port), consolePort, 'Expected a decimal emulator console port')
  } else assert.equal(consolePort, undefined, 'Empty emulator console port')
  const used = new Set(
    inventories.flatMap((text) =>
      Array.from(text.matchAll(/^emulator-(\d+)\s/gm), (m) => Number(m[1]))
    )
  )
  const first = Number(consolePort ?? 5700)
  for (let port = first; port <= (consolePort ? first : 5798); port += 2)
    if (!used.has(port) && (await free(port)) && (await free(port + 1))) return port
  throw Error('No free emulator port pair')
}

// In automatic mode start the local ADB daemon if needed, then check what it
// actually discovered. Shared hosts must select an explicit, vacant port.
export function requireEmptyInventory(read: Device) {
  assert.ok(
    !read('devices')
      .split('\n')
      .slice(1)
      .some((l) => l.trim()),
    'Another Android device is attached'
  )
}

export function bootTransport(list: string, requested?: string) {
  const devices = list
    .split('\n')
    .map((line) => line.trim())
    .filter(
      (line) => line && (!requested || line.split(/\s/)[0] === 'emulator-' + requested)
    )
  assert.ok(devices.length <= 1, 'Another device appeared during boot')
  return devices[0]?.match(/^(emulator-\d+)\s+device$/)?.[1]
}

export function sdkEmulatorRunning(processes: string, sdk: string) {
  return processes.split('\n').some((line) => {
    const command = line.trim()
    if (!command.startsWith(join(sdk, 'emulator') + '/')) return false
    return /^(?:emulator|qemu\/[^/]+\/qemu-system-\S+)(?:\s|$)/.test(
      command.slice(join(sdk, 'emulator').length + 1)
    )
  })
}

function sdkBusy(sdk: string) {
  return sdkEmulatorRunning(
    execFileSync('ps', ['-axww', '-o', 'command='], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }),
    sdk
  )
}

function assertPhoneSerial(serial: string) {
  assert.match(
    serial,
    /^(?!emulator-)[a-zA-Z0-9][a-zA-Z0-9._-]*$/,
    'Expected a physical USB serial'
  )
}

function inspect(
  device: Device,
  serial: string,
  avd: string,
  renderer: string
): Hardware {
  const shell = (...args: string[]) => device('shell', ...args)
  const physical = renderer === 'physical'
  const hostGpu = physical
    ? 'physical'
    : process.platform === 'darwin'
      ? JSON.parse(
          execFileSync('system_profiler', ['SPDisplaysDataType', '-json'], {
            encoding: 'utf8',
          })
        )
          .SPDisplaysDataType.map((d: { sppci_model: string }) => d.sppci_model)
          .join(', ')
      : execFileSync('lscpu', { encoding: 'utf8' }).match(/^Model name:\s*(.+)$/m)?.[1] +
        ' (software GPU)'
  return {
    serial,
    avd,
    renderer,
    hostGpu,
    size: shell('wm', 'size'),
    density: shell('wm', 'density'),
    cores: shell('cat', '/sys/devices/system/cpu/online'),
    ramKiB: Number(shell('cat', '/proc/meminfo').match(/^MemTotal:\s+(\d+) kB$/m)?.[1]),
    heap: shell('getprop', 'dalvik.vm.heapgrowthlimit'),
    abi: shell('getprop', 'ro.product.cpu.abi'),
    image: physical ? shell('getprop', 'ro.build.id') : profile.image + ';' + abi,
    fingerprint: shell('getprop', 'ro.build.fingerprint'),
    bootId: shell('cat', '/proc/sys/kernel/random/boot_id'),
  }
}

export async function withDevice<T>(
  dir: string,
  run: (device: Device, h: Hardware, pid: number) => Promise<T>,
  phone?: string
) {
  const sdk =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    join(homedir(), 'Library/Android/sdk')
  const adb = join(sdk, 'platform-tools/adb')
  const server = Number(process.env.ANDROID_ADB_SERVER_PORT || 5037)
  const env: NodeJS.ProcessEnv = { ...process.env, ANDROID_HOME: sdk }
  delete env.ADB_SERVER_SOCKET
  const read = (...args: string[]) =>
    execFileSync(adb, ['-P', String(server), ...args], {
      env,
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 16 * 1024 * 1024,
    }).trim()
  if (phone !== undefined) {
    assertPhoneSerial(phone)
    const device: Device = (...args) => read('-s', phone, ...args)
    assert.equal(device('get-serialno'), phone)
    for (const key of ['ro.kernel.qemu', 'ro.boot.qemu'])
      assert.notEqual(device('shell', 'getprop', key), '1', 'Not a physical phone')
    const h = inspect(device, phone, 'physical-low-end', 'physical')
    verifyHardware(h, 'physical-low-end')
    save(join(dir, 'hardware.json'), h)
    return run(device, h, 0)
  }
  const deadline = Date.now() + 20 * 60000
  while (sdkBusy(sdk)) {
    assert(
      Date.now() < deadline,
      'Another emulator from this SDK is still running after 20 minutes'
    )
    await sleep(5000)
  }
  const home = mkdtempSync(
    join(
      process.env.ANDROID_AVD_HOME || join(homedir(), '.android/avd'),
      'thestralui-native-timing-budgets-low-end-'
    )
  )
  const name = home.split('/').pop()!
  const avd = join(home, name + '.avd')
  Object.assign(env, {
    ANDROID_AVD_HOME: home,
    HOME: home,
    CFFIXED_USER_HOME: home,
    ANDROID_EMULATOR_HOME: home,
  })
  const remove = () => rmSync(home, { recursive: true, force: true })
  // reserved() exits synchronously on interruption. Cover the interval between
  // creating the private AVD and spawning the emulator as well.
  process.once('exit', remove)
  const interrupt = () => process.exit(1)
  process.once('SIGINT', interrupt)
  process.once('SIGTERM', interrupt)
  try {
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
        profile.image + ';' + abi,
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
    const servers = Array.from(new Set([5037, 5137, server]))
    const inventories = await Promise.all(servers.map(inventory))
    const requested = process.env.NATIVE_TIMING_BUDGETS_EMULATOR_PORT
    if (!requested) {
      // Avoid starting or restarting an ADB daemon on a shared host.
      assert.ok(
        inventories.every((list) => !list.trim()),
        'Set NATIVE_TIMING_BUDGETS_EMULATOR_PORT to a vacant port on a shared host'
      )
      requireEmptyInventory(read)
    }
    const port = await chooseConsolePort(inventories, requested)
    const consolePort = String(port)
    const target = 'emulator-' + consolePort
    save(join(dir, 'device-selection.json'), {
      servers,
      occupied: inventories.map((list) => list.match(/^emulator-\d+/gm) ?? []),
      serial: target,
      name,
    })
    assert(!sdkBusy(sdk), 'A second emulator from this SDK started during provisioning')
    const fd = openSync(join(dir, 'emulator.log'), 'wx')
    const child = spawn(
      join(sdk, 'emulator/emulator'),
      [
        '-avd',
        name,
        '-ports',
        port + ',' + (port + 1),
        '-cores',
        String(profile.cores),
        '-lowram',
        '-no-window',
        '-no-audio',
        '-no-metrics',
        '-crash-report-mode',
        'disabled',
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
    const running = () => child.pid && child.exitCode === null && !child.signalCode
    const device: Device = (...args) => {
      assert(running(), 'Measured emulator exited')
      return read('-s', target, ...args)
    }
    const ownsConsole = () => device('emu', 'avd', 'name').split('\n')[0].trim() === name
    let stopping = false
    function stop() {
      if (!running() || stopping) return
      stopping = true
      try {
        if (ownsConsole()) {
          console.log(target, name, device('emu', 'kill'))
          return
        }
      } catch (error) {
        console.error('Could not stop the owned AVD via adb', error)
      }
      // During a failed boot there may never be an ADB transport. Only the
      // process we spawned may be terminated by PID, never an inventory entry.
      child.kill('SIGTERM')
    }
    // An exit handler cannot await 'close'. Allow adb time to finish shutdown
    // before the next handler deletes the private AVD, even on SIGTERM.
    const interrupted = () => {
      stop()
      if (!running()) return
      const until = Date.now() + 10000
      while (Date.now() < until) {
        const state = spawnSync('ps', ['-p', String(child.pid), '-o', 'state='], {
          encoding: 'utf8',
        })
        if (state.status === 1 || state.stdout?.trim().startsWith('Z')) return
        execFileSync('sleep', ['0.1'])
      }
      child.kill('SIGKILL')
    }
    process.prependOnceListener('exit', interrupted)
    try {
      const bootDeadline = Date.now() + 300000
      let serial: string | undefined
      while (Date.now() < bootDeadline && running()) {
        if (bootTransport(await inventory(server), requested) === target) {
          assert(ownsConsole(), 'Selected transport does not belong to the measured AVD')
          if (device('shell', 'getprop', 'sys.boot_completed') === '1') {
            serial = device('get-serialno')
            break
          }
        }
        await sleep(1000)
      }
      if (serial && consolePort)
        assert.equal(serial, 'emulator-' + consolePort, 'Unexpected ADB transport')
      assert.ok(serial && child.pid, 'Dedicated headless AVD did not boot')
      const h = inspect(device, serial, name, renderer)
      save(join(dir, 'hardware.json'), h)
      verifyHardware(h)
      device('shell', 'wm', 'dismiss-keyguard')
      device('shell', 'svc', 'power', 'stayon', 'true')
      return await run(device, h, child.pid)
    } finally {
      stop()
      const killer = setTimeout(() => child.kill('SIGKILL'), 10000)
      try {
        await done
      } finally {
        clearTimeout(killer)
        process.off('exit', interrupted)
      }
      const shutdownDeadline = Date.now() + 10000
      while ((await inventory(server)).includes(target + '\t')) {
        assert(Date.now() < shutdownDeadline, 'Owned ADB transport did not exit')
        await sleep(250)
      }
    }
  } finally {
    remove()
    process.off('exit', remove)
    process.off('SIGINT', interrupt)
    process.off('SIGTERM', interrupt)
    assert(!existsSync(home), 'AVD cleanup failed')
    save(join(dir, 'avd-removed.json'), { name, removed: true })
  }
}
