import { expect, test } from 'bun:test'
import { createServer } from 'node:net'
import {
  bootTransport,
  chooseConsolePort,
  inventory,
  requireEmptyInventory,
  sdkEmulatorRunning,
  verifyHardware,
  type Hardware,
} from './device'

test('discovery uses only read-only ADB inventory and handles fragmented replies', async () => {
  const devices = 'emulator-5700\tdevice\nemulator-5702\toffline\n'
  const requests: string[] = []
  const server = createServer((socket) => {
    socket.once('data', (chunk) => {
      requests.push(chunk.toString())
      socket.write('OKAY' + devices.length.toString(16).padStart(4, '0'))
      setTimeout(() => socket.end(devices), 10)
    })
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('No mock ADB port')
    expect(await inventory(address.port)).toBe(devices)
    expect(requests).toEqual(['000chost:devices'])
  } finally {
    server.close()
  }
})

test('selection checks both inventories and both sockets before choosing a serial', async () => {
  const lists = ['emulator-5700\tdevice\n', 'emulator-5702\toffline\n']
  const probed: number[] = []
  const free = async (port: number) => {
    probed.push(port)
    return port !== 5704 && port !== 5707
  }
  expect(await chooseConsolePort(lists, undefined, free)).toBe(5708)
  expect(probed).toEqual([5704, 5706, 5707, 5708, 5709])
  for (const taken of ['5700', '5702', '5704', '5706', '5588', '5701', '5800']) {
    await expect(chooseConsolePort(lists, taken, free)).rejects.toThrow()
  }
  for (const invalid of ['', '05700', '5700.0', '5700 ']) {
    await expect(chooseConsolePort([], invalid, free)).rejects.toThrow()
  }
})

test('automatic boot requires an empty daemon and a single transport', () => {
  const empty = 'List of devices attached\n'
  requireEmptyInventory(() => empty)
  for (const line of ['emulator-5600\tdevice', 'phone\toffline']) {
    expect(() => requireEmptyInventory(() => empty + line)).toThrow(/attached/)
    expect(() => bootTransport(line + '\nemulator-5700\tdevice')).toThrow(/appeared/)
  }
  expect(bootTransport('emulator-5700\tdevice')).toBe('emulator-5700')
})

test('shared boot rejects ambiguous transports and never selects a peer', () => {
  const peer = 'emulator-57000\tdevice\nemulator-5600\tdevice\n'
  const selected = 'emulator-5700\tdevice\n'
  expect(bootTransport(peer, '5700')).toBeUndefined()
  expect(bootTransport(peer + 'emulator-5700\toffline', '5700')).toBeUndefined()
  expect(bootTransport(peer + selected, '5700')).toBe('emulator-5700')
  expect(() => bootTransport(peer + selected + selected, '5700')).toThrow(/appeared/)
})

test('an active emulator blocks its own SDK only, including headless QEMU', () => {
  const sdk = '/users/lane/Android/sdk'
  const other =
    '/users/peer/Android/sdk/emulator/qemu/darwin-aarch64/qemu-system-aarch64-headless -avd Jun'
  expect(sdkEmulatorRunning(other, sdk)).toBe(false)
  expect(
    sdkEmulatorRunning(
      other + '\n  ' + sdk + '/emulator/emulator -avd Pixel_6_API_31',
      sdk
    )
  ).toBe(true)
  expect(
    sdkEmulatorRunning(
      sdk +
        '/emulator/qemu/darwin-aarch64/qemu-system-aarch64-headless -avd Outing_Pixel_Tablet_36',
      sdk
    )
  ).toBe(true)
})

test('physical evidence cannot qualify the measured emulator or an emulator serial', () => {
  const hardware: Hardware = {
    serial: 'phone123',
    avd: 'physical-low-end',
    renderer: 'physical',
    bootId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    ramKiB: 2000000,
    fingerprint: 'phone',
    abi: 'arm64-v8a',
    heap: '192m',
    cores: '0-3',
    image: 'android',
    hostGpu: 'physical',
    size: 'Physical size: 720x1600',
    density: 'Physical density: 320',
  }
  verifyHardware(hardware, 'physical-low-end')
  expect(() => verifyHardware(hardware)).toThrow()
  for (const serial of ['emulator-5600', '127.0.0.1:5555', '', '-d'])
    expect(() => verifyHardware({ ...hardware, serial }, 'physical-low-end')).toThrow()
})
