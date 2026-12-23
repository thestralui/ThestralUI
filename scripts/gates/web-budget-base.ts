import { spawnSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

export const bandLimits = {
  primitives: 1024,
  simple: 2560,
  inputs: 5120,
  overlays: 7168,
  heavy: 15360,
  datetime: 81920,
} as const

// A history-free handover can supply its reviewed predecessor as a directory.
export function readBaseBudget(path: string): unknown | undefined {
  const directory = process.env.PERFORMANCE_BUDGETS_BASE_DIR
  const revision = process.env.PERFORMANCE_BUDGETS_BASE_REF
  if (directory) {
    if (revision || process.env.GITHUB_ACTIONS)
      throw Error(
        'Use PERFORMANCE_BUDGETS_BASE_DIR only for a local comparison without PERFORMANCE_BUDGETS_BASE_REF'
      )
    if (!statSync(directory).isDirectory())
      throw Error(`Invalid PERFORMANCE_BUDGETS_BASE_DIR: ${directory}`)
    try {
      return JSON.parse(readFileSync(join(directory, path), 'utf8'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      throw error
    }
  }
  if (process.env.GITHUB_ACTIONS && !revision)
    throw Error('Missing CI comparison revision PERFORMANCE_BUDGETS_BASE_REF')
  const ref = revision ?? 'HEAD'
  const git = spawnSync(
    'git',
    ['--no-replace-objects', 'show', '--end-of-options', ref + ':' + path],
    {
      encoding: 'utf8',
      env: { ...process.env, LC_ALL: 'C' },
      maxBuffer: 16 * 1024 * 1024,
    }
  )
  if (git.error) throw git.error
  if (git.status === 0) return JSON.parse(git.stdout)
  const message = git.stderr.trim()
  if (
    git.status === 128 &&
    [
      `fatal: path '${path}' does not exist in '${ref}'`,
      `fatal: path '${path}' exists on disk, but not in '${ref}'`,
    ].includes(message)
  )
    return undefined
  throw Error(
    `Cannot read budget from ${ref}: ${message}. For a history-free checkout, supply PERFORMANCE_BUDGETS_BASE_DIR.`
  )
}
