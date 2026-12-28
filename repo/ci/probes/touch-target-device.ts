import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkDeviceFrames } from '../../../tests/e2e/native/utils/touchTarget'
import type { Gate } from './run'

export function deviceTargetGate(platform: 'ios' | 'android'): Gate {
  const cwd = 'apps/harness'
  return {
    name: `touch-target-device-${platform}`,
    description: `Measure real ${platform} test-app pressable frames in headless Detox.`,
    async run() {
      const file = `touch-target-${platform}.json`
      const imported = process.env.A11Y_DEVICE_TARGETS_IMPORT_DIR
      if (imported) {
        if (process.env.GITHUB_ACTIONS !== 'true')
          throw Error('Device artifact import is restricted to GitHub Actions')
        const receipt = JSON.parse(await readFile(join(imported, file), 'utf8'))
        return {
          violations: checkDeviceFrames(receipt, platform),
          notes: [`Validated nine raw ${platform} frames from the current Actions run.`],
        }
      }
      if (platform === 'ios' && process.platform !== 'darwin')
        throw Error('iOS Detox requires macOS and CoreSimulator')
      if (!existsSync(join(cwd, platform))) {
        throw Error(
          `Missing ${cwd}/${platform} native project. Prepare the Expo Detox app on the device host.`
        )
      }
      const dir = await mkdtemp(join(tmpdir(), `a11y-device-targets-${platform}-`))
      const report = join(dir, file)
      try {
        const suite = spawnSync(
          'bun',
          [
            'run',
            `detox:run:${platform}`,
            '../../tests/e2e/native/A11yTouchTarget.test.ts',
          ],
          {
            cwd,
            env: { ...process.env, HEADLESS: '1', A11Y_DEVICE_TARGETS_REPORT: report },
            stdio: 'inherit',
          }
        )
        if (suite.error) throw suite.error
        if (suite.status !== 0)
          throw Error(`${platform} Detox failed (${suite.signal ?? suite.status})`)
        const raw = await readFile(report, 'utf8')
        const violations = checkDeviceFrames(JSON.parse(raw), platform)
        const exportDir = process.env.A11Y_DEVICE_TARGETS_EXPORT_DIR
        if (exportDir) {
          await mkdir(exportDir, { recursive: true })
          await writeFile(join(exportDir, file), raw, { flag: 'wx' })
        }
        return {
          violations,
          notes: [`Seven ${platform} targets and a one-unit undersize control measured.`],
        }
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    },
  }
}
