import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { engines, families, schemes, viewports } from '../../code/test-app/visual/matrix'
import type { Gate } from './run'

const visualDir = 'code/test-app/visual'

export function compareScreenshots(root: string) {
  execFileSync(
    'node',
    [
      require.resolve('@playwright/test/cli'),
      'test',
      '--config',
      join(visualDir, 'playwright.config.ts'),
      '--update-snapshots=none',
      ...(process.env.VISUAL_REGRESSION_CHROMIUM_ONLY === '1'
        ? ['--project=chromium']
        : []),
    ],
    { cwd: root, stdio: 'inherit' }
  )
}

export default {
  name: 'visual-regression',
  description: 'Check every Mac visual baseline and compare component states on macOS.',
  async run() {
    const dir = join(visualDir, 'baselines/darwin')
    const found = new Set(
      existsSync(dir) ? new Bun.Glob('**/*.png').scanSync({ cwd: dir }) : []
    )
    const errors: string[] = []
    let count = 0
    for (const engine of engines) {
      for (const family of Object.keys(families)) {
        for (const scheme of schemes) {
          for (const [size, viewport] of Object.entries(viewports)) {
            const file = `${engine}/${family}-${scheme}-${size}.png`
            count++
            if (!found.delete(file)) {
              errors.push(`Missing ${file}`)
              continue
            }
            const image = readFileSync(join(dir, file))
            if (
              image.length < 33 ||
              image.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
              image.toString('ascii', 12, 16) !== 'IHDR' ||
              image.readUInt32BE(16) !== viewport.width ||
              image.readUInt32BE(20) !== viewport.height
            ) {
              errors.push(`Invalid PNG or viewport: ${file}`)
            }
          }
        }
      }
    }
    for (const file of found) errors.push(`Unreferenced ${file}`)
    if (errors.length) {
      throw Error(
        `${errors.length} visual baseline errors under ${dir}\n${errors.slice(0, 10).join('\n')}`
      )
    }
    const notes = [`${count} macOS baseline files match the visual roster.`]
    if (process.platform === 'darwin') {
      compareScreenshots(process.cwd())
      notes.push('Compared component screenshots.')
    } else {
      notes.push('The macOS workflow runs the browser pixel comparisons.')
    }
    if (process.env.VISUAL_REGRESSION_CHROMIUM_ONLY === '1') {
      throw Error(
        'PENDING-HOST-RUN: Firefox and WebKit visual comparisons require the full host run.'
      )
    }
    return { violations: [], notes }
  },
} satisfies Gate
