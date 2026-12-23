import { cpSync, rmSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

// Qualification restores a private copy of packages/app between compiler rewrites.
export function resetCopy(cwd: string) {
  const source = process.env.TEST_INTEGRITY_NEXT_FIXTURE_SOURCE
  if (!source) return false
  const reports = resolve(source, '../../../test-results/integrity')
  const fixture = relative(reports, cwd)
  if (!fixture || fixture.startsWith('..') || resolve(cwd) === resolve(source))
    throw Error('Expected an isolated Next fixture')
  const app = join(cwd, 'packages/app')
  rmSync(app, { recursive: true, force: true })
  cpSync(join(source, 'packages/app'), app, { recursive: true })
  return true
}
