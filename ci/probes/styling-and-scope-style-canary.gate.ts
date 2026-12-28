import { spawnSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { loadBaseline } from '../../repo/ci/lib/exceptions'
import type { Gate } from './run'
import { requiredComponent } from './styling-and-scope-style-files'

const gateName = 'styling-and-scope-style-literals'

export async function proveStyleGate(root: string) {
  const fixture = await mkdtemp(join(tmpdir(), 'thestralui-style-canary-'))
  try {
    for (const family of ['core', 'ui', 'compiler', 'packages'])
      await mkdir(join(fixture, 'code', family), { recursive: true })
    await mkdir(join(fixture, 'packages/content/fonts'), { recursive: true })
    const targets = [
      requiredComponent,
      'code/core/web/reset.css',
      'code/core/core/reset.css',
    ]
    for (const path of targets) {
      await mkdir(dirname(join(fixture, path)), { recursive: true })
      await cp(join(root, path), join(fixture, path))
    }
    const gatesDir = join(fixture, 'ci/probes')
    await mkdir(gatesDir, { recursive: true })
    await symlink(
      join(import.meta.dir, gateName + '.gate.ts'),
      join(gatesDir, gateName + '.gate.ts')
    )
    const { entries } = await loadBaseline(gateName, root)
    await mkdir(join(fixture, 'ci/baselines'), { recursive: true })
    await writeFile(
      join(fixture, 'ci/baselines', gateName + '.json'),
      JSON.stringify({ entries: entries.filter((entry) => targets.includes(entry.path)) })
    )
    function run() {
      const result = spawnSync(
        process.execPath,
        [join(import.meta.dir, 'run.ts'), gateName],
        { cwd: fixture, encoding: 'utf8' }
      )
      if (result.error) throw result.error
      return { status: result.status, output: result.stdout + result.stderr }
    }
    const before = run()
    if (before.status !== 0) throw Error('Clean canary copy failed: ' + before.output)
    const file = join(fixture, requiredComponent)
    const source = await readFile(file, 'utf8')
    const anchor = /\bButtonFrame\s*=\s*styled\s*\(\s*View\s*,\s*\{/
    if (!anchor.test(source))
      throw Error('Cannot locate ButtonFrame styles in ' + requiredComponent)
    await writeFile(file, source.replace(anchor, '$&\n  borderRadius: 97,'))
    const after = run()
    const diagnostics = after.output
      .split('\n')
      .filter((line) => line.startsWith('  new '))
    if (
      after.status !== 1 ||
      diagnostics.length !== 1 ||
      !diagnostics[0].includes(requiredComponent + ':') ||
      !diagnostics[0].includes('[raw-radius] borderRadius: 97 (')
    )
      throw Error(
        'Expected exactly one new ButtonFrame radius diagnostic: ' + after.output
      )
    return { violations: [], notes: [diagnostics[0].trim()] }
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
}

export default {
  name: 'styling-and-scope-style-canary',
  description:
    'Inject a raw radius into a disposable copy of ButtonFrame and require exactly one gate failure.',
  async run() {
    return proveStyleGate(process.cwd())
  },
} satisfies Gate
