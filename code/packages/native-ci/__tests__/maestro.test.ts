import { expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { ensureMaestro } from '../src/deps'
import { ensureBootedSimulator, getBootedSimulatorUDID } from '../src/ios-utils'

test('Maestro is available in the installing process without reloading a shell profile', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'maestro-path-'))
  const { PATH, MAESTRO_DIR } = process.env
  try {
    process.env.PATH = directory + ':/usr/bin:/bin'
    process.env.MAESTRO_DIR = join(directory, 'maestro')
    // Stand in for the installer without reaching the network or editing shell profiles.
    writeFileSync(
      join(directory, 'curl'),
      `#!/bin/sh
echo 'mkdir -p "$MAESTRO_DIR/bin" && touch "$MAESTRO_DIR/bin/maestro" && chmod +x "$MAESTRO_DIR/bin/maestro"'
`,
      { mode: 0o755 }
    )
    await ensureMaestro()
    expect(Bun.which('maestro', { PATH: process.env.PATH })).toBe(
      join(directory, 'maestro/bin/maestro')
    )
  } finally {
    process.env.PATH = PATH
    if (MAESTRO_DIR === undefined) delete process.env.MAESTRO_DIR
    else process.env.MAESTRO_DIR = MAESTRO_DIR
    rmSync(directory, { recursive: true, force: true })
  }
})

test('an explicit iOS target never falls back to another booted simulator', () => {
  const directory = mkdtempSync(join(tmpdir(), 'maestro-device-'))
  const { PATH, DETOX_DEVICE_UDID } = process.env
  try {
    const first = '11111111-1111-1111-1111-111111111111'
    const second = '22222222-2222-2222-2222-222222222222'
    writeFileSync(
      join(directory, 'xcrun'),
      `#!/bin/sh
[ "$*" = "simctl list devices booted" ] || exit 1
echo "iPhone (${first}) (Booted)"
echo "iPhone (${second}) (Booted)"
`,
      { mode: 0o755 }
    )
    process.env.PATH = directory
    process.env.DETOX_DEVICE_UDID = second
    expect(getBootedSimulatorUDID()).toBe(second)
    process.env.DETOX_DEVICE_UDID = '33333333-3333-3333-3333-333333333333'
    expect(getBootedSimulatorUDID()).toBeNull()
    expect(ensureBootedSimulator).toThrow()
  } finally {
    process.env.PATH = PATH
    if (DETOX_DEVICE_UDID === undefined) delete process.env.DETOX_DEVICE_UDID
    else process.env.DETOX_DEVICE_UDID = DETOX_DEVICE_UDID
    rmSync(directory, { recursive: true, force: true })
  }
})
