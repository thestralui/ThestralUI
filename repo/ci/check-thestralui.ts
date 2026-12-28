import { spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverWorkspaces } from '../build/workspaces'

const root = join(import.meta.dir, '../..')
const cli = require.resolve('@thestralui/cli')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

// The released dependency checker expands each glob separately, losing the
// exclusions for independently installed fixtures. Give it the concrete Bun
// membership and the same lockfile, configuration and physical installs.
manifest.workspaces = discoverWorkspaces(root).map((pkg) => pkg.relativeDir)
const directory = mkdtempSync(join(tmpdir(), 'thestralui-check-'))
try {
  for (const entry of readdirSync(root)) {
    if (entry === 'package.json' || entry === '.git') continue
    symlinkSync(join(root, entry), join(directory, entry))
  }
  writeFileSync(join(directory, 'package.json'), JSON.stringify(manifest))
  const deps = spawnSync('node', [cli, 'check', '--deps-only'], {
    cwd: directory,
    stdio: 'inherit',
  })
  // Style discovery needs the original Git checkout, including its index.
  const styles = spawnSync('node', [cli, 'check', '--styles-only'], {
    cwd: root,
    stdio: 'inherit',
  })
  if (deps.error) throw deps.error
  if (styles.error) throw styles.error
  if (deps.status !== 0 || styles.status !== 0) process.exitCode = 1
} finally {
  rmSync(directory, { recursive: true, force: true })
}
