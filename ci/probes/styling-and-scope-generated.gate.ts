import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { Violation } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import { emit } from './styling-and-scope-output'

export function drift(path: string, checkedIn: string, regenerated: string): Violation[] {
  if (!regenerated.trim()) throw Error(`Generator returned empty output for ${path}`)
  if (checkedIn === regenerated) return []
  const digest = (value: string) => createHash('sha256').update(value).digest('hex')
  return [
    {
      path,
      rule: 'generated-output-drift',
      snippet: `${digest(checkedIn)} -> ${digest(regenerated)}`,
      message: `Regenerated output differs from ${path}`,
    },
  ]
}

export default {
  name: 'styling-and-scope-generated',
  description:
    'Regenerate current themes, palette scales, CSS metadata and checked-in config CSS.',
  async run() {
    const violations: Violation[] = []
    execFileSync(process.execPath, [
      'run',
      '--cwd',
      'packages/content/themes',
      'generate',
      '--check',
    ])
    execFileSync('node', ['repo/build/types/generate-css-style-props.mjs', '--check'])
    execFileSync('node', ['repo/build/check-public-routes.mjs', '--check'])
    execFileSync(process.execPath, [
      'run',
      '--cwd',
      'packages/content/themes',
      'check:v5-color-scales',
    ])
    execFileSync(process.execPath, [
      'run',
      '--cwd',
      'packages/content/presets',
      'check:v6-tailwind-defaults',
    ])
    for (const dir of ['tests/consumers/next-turbopack']) {
      const build = (await import(resolve(dir, 'thestralui.build.ts'))).default
      const path = join(dir, build.outputCSS)
      const config = build.config.startsWith('.')
        ? resolve(dir, build.config)
        : build.config
      violations.push(
        ...drift(path, await readFile(path, 'utf8'), emit('artifact', config))
      )
    }
    return {
      violations,
      notes: [
        'Compared generated themes, color scales, the CSS registry, config subpath fallbacks and the configured CSS artifact.',
      ],
    }
  },
} satisfies Gate
