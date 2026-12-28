import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { globSync } from 'glob'

export type ReleaseLane = 'regular' | 'lsp' | 'vscode' | 'private'

export interface Workspace {
  name: string
  /** Absolute package directory. */
  root: string
  /** Repository-relative path, in the same form as bun.lock. */
  relativeDir: string
  private: boolean
  lane: ReleaseLane
  manifest: Record<string, any> & { name: string }
}

function releaseLane(name: string, isPrivate: boolean): ReleaseLane {
  // The extension and LSP platform packages are private in the Bun workspace
  // but have independent release workflows.
  if (name === 'thestralui-language-service') return 'vscode'
  if (name === '@thestralui/lsp' || name.startsWith('@thestralui/lsp-')) return 'lsp'
  return isPrivate ? 'private' : 'regular'
}

/**
 * Expand the declared workspaces once, at arbitrary depth. Source audits also
 * cover standalone projects (for example a nested starter with its own lock).
 * These must never become build or release inputs just because they are audited.
 */
export function discoverWorkspaces(
  rootDir = process.cwd(),
  { includeStandalone = false } = {}
): Workspace[] {
  const cwd = resolve(rootDir)
  const file = join(cwd, 'package.json')
  const config = existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).workspaces
  const declared: string[] = Array.isArray(config) ? config : (config?.packages ?? [])
  const patterns = new Set<string>()
  const ignore = ['**/node_modules/**', '**/dist/**', '**/Pods/**', '**/target/**']
  for (const pattern of declared) {
    if (pattern.startsWith('!')) {
      if (!includeStandalone) ignore.push(join(pattern.slice(1), 'package.json'))
      continue
    }
    const top = pattern.replace(/^\.\//, '').split('/')[0]
    patterns.add(includeStandalone ? top + '/**' : pattern)
  }
  // Some release previews contain only packages, with no root manifest.
  if (includeStandalone && !existsSync(file)) patterns.add('**')
  if (!patterns.size) throw Error('No workspace patterns in package.json')

  const files = globSync(
    Array.from(patterns, (pattern) => join(pattern, 'package.json')),
    {
      cwd,
      ignore,
      nodir: true,
    }
  )
  const names = new Map<string, string>()
  const workspaces: Workspace[] = []
  for (const path of files.sort()) {
    const relativeDir = dirname(path).split(sep).join('/')
    if (relativeDir === '.') continue
    const manifest = JSON.parse(readFileSync(join(cwd, path), 'utf8'))
    const { name } = manifest
    if (typeof name !== 'string' || !name)
      throw Error(`Missing workspace name in ${path}`)
    const previous = names.get(name)
    if (previous) throw Error(`Duplicate workspace ${name}: ${previous}, ${relativeDir}`)
    names.set(name, relativeDir)
    workspaces.push({
      name,
      root: join(cwd, relativeDir),
      relativeDir,
      private: manifest.private === true,
      lane: releaseLane(name, manifest.private === true),
      manifest,
    })
  }
  if (!workspaces.length) throw Error(`No workspace packages found in ${cwd}`)
  return workspaces
}
