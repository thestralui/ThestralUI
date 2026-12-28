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
  'tests/e2e/native/artifacts',
  '{code,apps,tests,packages,devtools}/*/**/.thestralui/{*.config.*js,*.config.json,prompt.md,thestralui-core.*.mjs}',
  '{tests/consumers,apps/starters}/zero-runtime/.thestralui/{zero,global,rules}/**/*.json',
  '{tests/consumers,apps/starters}/zero-runtime/{dist-*/**/*.{js,css,html},.next-*,receipts.json,next-env.d.ts}',
  '{tests/consumers,apps/starters}/zero-runtime/{public,public-metro}/{thestralui-islands/*.js,thestralui-zero.css}',
  'apps/starters/expo-next/{packages/design/thestralui.generated.css,apps/next/next-env.d.ts}',
  'apps/starters/remix/build/{client,server}/**/*.{js,css,html}',
  'tests/consumers/integration/{dist,dist-ssr,dist-ssr-streaming,dist-thestralui}/**/*.{js,css,html}',
  'tests/conformance/tailwind/out/*.json',
]

export function testInputs(root = process.cwd()): string[] {
  const roots = ['code', 'apps', 'tests', 'packages', 'devtools'].filter((dir) =>
    existsSync(join(root, dir))
  )
  if (!roots.length) return []
  const result = spawnSync(
    'rg',
    [
      '--files',
      '--null',
      '--hidden',
      '--no-ignore',
      ...outputs.flatMap((path) => ['--glob', '!' + path]),
      ...roots,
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
  if (created.length)
    throw Error('Tests left files under workspace roots:\n' + created.join('\n'))
}
