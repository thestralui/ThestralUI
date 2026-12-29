import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { discoverWorkspaces } from '../../repo/build/workspaces'
import { DEPENDENCY_FIELDS } from '../../repo/release/v3-release-dry-run-lib'

// These fixtures have only local workspaces, with no third-party dependencies.
function workspaceLock(root: string) {
  function workspace(path: string) {
    const manifest = JSON.parse(readFileSync(join(root, path, 'package.json'), 'utf8'))
    for (const field of DEPENDENCY_FIELDS) {
      assert.deepEqual(
        manifest[field] ?? {},
        {},
        `${manifest.name} has unexpected ${field}`
      )
    }
    return { name: manifest.name, ...(manifest.version && { version: manifest.version }) }
  }
  const workspaces: Record<string, { name: string; version?: string }> = {
    '': workspace(''),
  }
  const packages: Record<string, string[]> = {}
  for (const { relativeDir: path } of discoverWorkspaces(root)) {
    workspaces[path] = workspace(path)
    const { name } = workspaces[path]
    packages[name] = [name + '@workspace:' + path]
  }
  return { lockfileVersion: 3, configVersion: 1, workspaces, packages }
}

export function writeFixtureLock(root: string) {
  writeFileSync(join(root, 'bun.lock'), JSON.stringify(workspaceLock(root)))
}

export function bunFixtureTree(cwd: string) {
  return Bun.stripANSI(
    execFileSync('bun', ['pm', 'ls', '--all'], { cwd, encoding: 'utf8' })
  )
}

export function linkFixtureWorkspaces(snapshot: string) {
  const lock = workspaceLock(snapshot)
  assert.deepEqual(JSON.parse(readFileSync(join(snapshot, 'bun.lock'), 'utf8')), lock)
  const modules = join(snapshot, 'node_modules')
  mkdirSync(modules)
  for (const [path, { name }] of Object.entries(lock.workspaces)) {
    if (path) symlinkSync(join(snapshot, path), join(modules, name), 'dir')
  }
  const tree = bunFixtureTree(snapshot)
  for (const [entry] of Object.values(lock.packages)) assert(tree.includes(entry), entry)
}
