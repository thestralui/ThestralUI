import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { dimensions, screenshots } from '../../code/test-app/visual/native/config'
import type { Gate } from './run'

const app = 'code/test-app'

export function validateNativeBaselines() {
  const dir = join(app, 'visual/baselines-native')
  const found = new Set(
    existsSync(dir) ? new Bun.Glob('**/*.png').scanSync({ cwd: dir }) : []
  )
  const errors: string[] = []
  for (const { config, path: file } of screenshots) {
    const { width, height } = dimensions[config]
    if (!found.delete(file)) {
      errors.push(`Missing ${file}`)
      continue
    }
    const image = readFileSync(join(dir, file))
    if (
      image.length < 45 ||
      image.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
      image.toString('ascii', 12, 16) !== 'IHDR' ||
      image.readUInt32BE(16) !== width ||
      image.readUInt32BE(20) !== height ||
      image.toString('ascii', image.length - 8, image.length - 4) !== 'IEND'
    ) {
      errors.push(`Invalid PNG or dimensions (expected ${width}×${height}): ${file}`)
    }
  }
  for (const file of found) errors.push(`Unreferenced ${file}`)
  if (errors.length) {
    throw Error(
      `${errors.length} native baseline errors under ${dir}\n${errors.slice(0, 10).join('\n')}`
    )
  }
  return screenshots.length
}

export default {
  name: 'native-visual',
  description:
    'Check native, styled, component and wiring baselines and compare phone screenshots on macOS.',
  async run() {
    const count = validateNativeBaselines()
    const notes = [
      `${count} baselines match the four rosters, reference samples and phone dimensions.`,
    ]
    if (process.platform === 'darwin') {
      // The full run compares components and wiring on the same phones as the native and styled sets.
      execFileSync('bun', ['run', 'visual:native'], { cwd: app, stdio: 'inherit' })
      notes.push(
        'Compared native, styled, component and wiring screenshots on iOS and Android.'
      )
    } else {
      notes.push('Live iOS and Android comparisons require the macOS device host.')
    }
    return { violations: [], notes }
  },
} satisfies Gate
