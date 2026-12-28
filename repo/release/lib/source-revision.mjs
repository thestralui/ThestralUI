import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readlinkSync } from 'node:fs'
import { join } from 'node:path'

// A dirty checkout has no Git tree OID. Bind its receipt to HEAD's tree and
// the exact paths, modes and bytes that differ, without writing a Git object.
export function sourceRevision(root = process.cwd()) {
  const command = (name, args) =>
    execFileSync(name, args, {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
      maxBuffer: 64 * 1024 * 1024,
    }).trimEnd()
  const checkout = existsSync(join(root, '.git'))
  const [commit, baseTree] = checkout
    ? command('git', ['log', '-1', '--format=%H%x00%T']).split('\0')
    : ['uncommitted', '']
  const names = checkout
    ? command('git', ['status', '--porcelain=v1', '-z', '--no-renames', '-uall'])
        .split('\0')
        .filter(Boolean)
        .map((entry) => entry.slice(3))
    : command('rg', ['--files', '--hidden', '--no-require-git', '-0'])
        .split('\0')
        .filter(Boolean)
  if (checkout && !names.length) return { commit, tree: baseTree }
  const hash = createHash('sha256').update(baseTree)
  for (const name of names.sort()) {
    const file = join(root, name)
    const stat = lstatSync(file, { throwIfNoEntry: false })
    if (stat && !stat.isFile() && !stat.isSymbolicLink())
      throw Error(`Unsupported source path: ${name}`)
    const content = stat?.isSymbolicLink()
      ? readlinkSync(file, { encoding: 'buffer' })
      : stat
        ? readFileSync(file)
        : null
    hash.update(
      JSON.stringify([
        name,
        stat?.mode ?? 0,
        content && createHash('sha256').update(content).digest('hex'),
      ])
    )
  }
  return {
    commit,
    tree: `${checkout ? 'worktree' : 'export'}-sha256:${hash.digest('hex')}`,
  }
}
