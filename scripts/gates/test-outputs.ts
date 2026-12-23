import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

// Source revision checks respect .gitignore. Workspace discovery and source
// globs don't, so also inventory hidden files, pruning only tool outputs.
const outputs = [
  'node_modules',
  '.turbo',
  '.next',
  'test-results',
  '.maestro-debug',
  '*.tsbuildinfo',
  '**/types/**/*.d.ts.map',
  'code/test-app/e2e/artifacts',
  'code/*/**/.thestralui/{*.config.*js,*.config.json,prompt.md,thestralui-core.*.mjs}',
  'code/{tests,starters}/zero-runtime/.thestralui/{zero,global,rules}/**/*.json',
  'code/{tests,starters}/zero-runtime/{dist-*/**/*.{js,css,html},.next-*,receipts.json,next-env.d.ts}',
  'code/{tests,starters}/zero-runtime/{public,public-metro}/{thestralui-islands/*.js,thestralui-zero.css}',
  'code/starters/monorepos/expo-next/{packages/design/thestralui.generated.css,apps/next/next-env.d.ts}',
  'code/starters/remix/build/{client,server}/**/*.{js,css,html}',
  'code/tests/integration/{dist,dist-ssr,dist-ssr-streaming,dist-thestralui}/**/*.{js,css,html}',
  'code/comparisons/tailwind-coverage/out/*.json',
]

export function testInputs(root = process.cwd()): string[] {
  if (!existsSync(join(root, 'code'))) return []
  const result = spawnSync(
    'rg',
    [
      '--files',
      '--null',
      '--hidden',
      '--no-ignore',
      ...outputs.flatMap((path) => ['--glob', '!' + path]),
      'code',
    ],
    { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
  )
  if (result.error) throw result.error
  if (result.status === 1) return []
  if (result.status !== 0) throw Error('Cannot inspect test outputs: ' + result.stderr)
  return result.stdout.split('\0').filter(Boolean).sort()
}

export function assertNoTestOutputs(before: string[], root = process.cwd()) {
  const existing = new Set(before)
  const created = testInputs(root).filter((path) => !existing.has(path))
  if (created.length) throw Error('Tests left files under code/:\n' + created.join('\n'))
}
