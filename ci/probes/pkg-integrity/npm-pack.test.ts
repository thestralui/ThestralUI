import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { packNpmWorkspaces } from './npm-pack'

test('npm packs the release manifests without editing source and rejects archive collisions', () => {
  const root = mkdtempSync(join(tmpdir(), 'pkg-integrity-npm-pack-test-'))
  function workspace(dir: string, name: string, dependencies = {}) {
    const manifest = { name, version: '1.0.0', dependencies, main: 'index.js' }
    mkdirSync(join(root, dir))
    writeFileSync(join(root, dir, 'package.json'), JSON.stringify(manifest))
    writeFileSync(join(root, dir, 'index.js'), 'module.exports = {}')
    return { path: join(dir, 'package.json'), manifest }
  }
  try {
    const dependency = workspace('one', '@thestralui/widget')
    const app = workspace('two', 'probe-app', { '@thestralui/widget': 'workspace:*' })
    const packed = packNpmWorkspaces(root, join(root, 'archives'), [app, dependency])
    expect(packed.size).toBe(2)
    const manifest = JSON.parse(
      execFileSync('tar', ['-xOzf', packed.get('probe-app')!, 'package/package.json'], {
        encoding: 'utf8',
      })
    )
    expect(manifest.dependencies).toEqual({ '@thestralui/widget': '1.0.0' })
    expect(manifest.name).toBe('@thestralui/probe-app')
    expect(manifest.repository.directory).toBe('two')
    expect(JSON.parse(readFileSync(join(root, app.path), 'utf8'))).toEqual(app.manifest)
    const collision = workspace('three', 'widget')
    expect(() =>
      packNpmWorkspaces(root, join(root, 'collision'), [collision, dependency])
    ).toThrow(/duplicate.*archive/i)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 30000)
