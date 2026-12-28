import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function apkIdentity(path: string): {
  apkSha256: string
  entryManifestSha256: string
} {
  return JSON.parse(
    execFileSync('python3', [join(import.meta.dir, 'apk-identity.py'), path], {
      encoding: 'utf8',
    })
  )
}

export const perf = 'tests/perf/android-timing'
export const budgetPath = perf + '/low-end-budget.json'
export function probeBlobs(root: string) {
  const paths = [
    'FrameActivity.kt',
    'FrameFixture.tsx',
    'entry.js',
    'low-end-profile.json',
  ].map((p) => perf + '/' + p)
  for (const f of [
    'frames.ts',
    'android.ts',
    'build.ts',
    'device.ts',
    'admission.ts',
    'process-state.ts',
    'measure.ts',
    'config.ts',
    'statistics.ts',
    'simulation.ts',
    'fixtures/studio-rounds.json',
    'power/power-bar.test.ts',
    'power/calibration.test.ts',
    'noise.ts',
    'protocol.ts',
    'relative.ts',
    'nightly.ts',
    'evidence.ts',
    'identity.ts',
    'apk-identity.py',
  ])
    paths.push('tests/perf/native-timing/' + f)
  paths.push(
    '.github/scripts/studio-native-timing-budgets-inventory/serve.py',
    '.github/scripts/studio-native-timing-budgets-inventory/timing-state.c'
  )
  return Object.fromEntries(
    paths.map((path) => {
      const bytes = readFileSync(join(root, path))
      return [
        path,
        createHash('sha1')
          .update('blob ' + bytes.length + '\0')
          .update(bytes)
          .digest('hex'),
      ]
    })
  )
}
