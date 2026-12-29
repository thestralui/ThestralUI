import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, relative } from 'node:path'
import { tmpdir } from 'node:os'
import type { PackageManifest } from '../../repo/release/v3-release-dry-run-lib'
import { prepareLockedCanary } from '../../repo/release/lib/locked-canary'
import { productionLicense, verifiedMit } from '../../repo/ci/lib/licences'
import { packWorkspace } from '../../repo/release/lib/workspace-archive'
import { bunFixtureTree } from './packaging-fixture'
import { proveGateRejection, runFixtureGate } from './self-test'

async function fixture(
  check: (
    root: string,
    pkg: Record<string, unknown>,
    lock: {
      lockfileVersion: number
      configVersion: number
      workspaces: Record<string, unknown>
      packages: Record<string, unknown>
    }
  ) => Promise<void>
) {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-dependencies-'))
  try {
    mkdirSync(join(root, 'packages/ui'), { recursive: true })
    mkdirSync(join(root, 'ci/probes'), { recursive: true })
    for (const gate of ['production-sbom', 'dependency-integrity'])
      symlinkSync(
        join(import.meta.dir, gate + '.gate.ts'),
        join(root, 'ci/probes', gate + '.gate.ts')
      )
    const rootPkg = { name: 'workspace', private: true, workspaces: ['packages/*'] }
    const pkg = { name: '@thestralui/ui', version: '1.0.0', license: 'MIT' }
    const lock = {
      lockfileVersion: 3,
      configVersion: 1,
      workspaces: {
        '': { name: rootPkg.name },
        'packages/ui': { name: pkg.name, version: pkg.version },
      },
      packages: { [pkg.name]: [pkg.name + '@workspace:packages/ui'] },
    }
    writeFileSync(join(root, 'package.json'), JSON.stringify(rootPkg))
    writeFileSync(join(root, 'packages/ui/package.json'), JSON.stringify(pkg))
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    await check(root, pkg, lock)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('licence gate scans a packed workspace and rejects a new licence', async () => {
  await fixture(async (root, pkg) => {
    const path = join(root, 'bom.json')
    const before = runFixtureGate(root, ['production-sbom'], {
      ...process.env,
      THESTRALUI_SBOM_PATH: path,
    })
    expect(before.status, before.output).toBe(0)
    const bom = JSON.parse(readFileSync(path, 'utf8'))
    expect(bom.bomFormat).toBe('CycloneDX')
    expect(bom.components).toHaveLength(1)
    expect(bom.components[0].hashes[0].content).toMatch(/^[0-9a-f]{128}$/)
    writeFileSync(
      join(root, 'packages/ui/package.json'),
      JSON.stringify({ ...pkg, license: 'GPL-3.0-only' })
    )
    const after = runFixtureGate(root, ['production-sbom'])
    expect(after.status, after.output).toBe(1)
    expect(after.output).toContain('component-license')
    proveGateRejection('production-sbom', before, after, /component-license/)
  })
}, 30000)

test('licence gate accepts an owner-reserved first-party workspace', async () => {
  await fixture(async (root, pkg) => {
    writeFileSync(
      join(root, 'packages/ui/package.json'),
      JSON.stringify({ ...pkg, license: 'UNLICENSED' })
    )
    const result = runFixtureGate(root, ['production-sbom'])
    expect(result.status, result.output).toBe(0)
  })
}, 30000)

test('rejects registry substitution of a scoped name, unsigned guest packages and manifest drift', async () => {
  await fixture(async (root, pkg, lock) => {
    const before = runFixtureGate(root, ['dependency-integrity'])
    expect(before.status, before.output).toBe(0)
    lock.packages['@thestralui/ui'] = [
      '@thestralui/ui@1.0.0',
      '',
      {},
      'sha512-' + Buffer.alloc(64, 1).toString('base64'),
    ]
    lock.packages['guest'] = ['guest@1.2.3', '', {}, 'sha1-invalid']
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    writeFileSync(
      join(root, 'packages/ui/package.json'),
      JSON.stringify({ ...pkg, dependencies: { guest: '1.2.3' } })
    )
    const after = runFixtureGate(root, ['dependency-integrity'])
    expect(after.status, after.output).toBe(1)
    expect(after.output).toContain('scoped-registry-resolution')
    proveGateRejection(
      'dependency-integrity',
      before,
      after,
      /scoped-registry-resolution/
    )
    expect(after.output).toContain('registry-integrity')
    expect(after.output).toContain('locked-dependencies')
  })
}, 30000)

test('a frozen release consumer roots the exact reviewed optional peer', async () => {
  await fixture(async (root, pkg, lock) => {
    const name = '@thestralui/ui'
    const source = join(root, 'packages/ui')
    const peer = { name: 'guest', version: '2.1.0', license: 'MIT' }
    const guestDir = join(root, 'node_modules/guest')
    mkdirSync(guestDir, { recursive: true })
    writeFileSync(join(guestDir, 'package.json'), JSON.stringify(peer))
    Object.assign(pkg, {
      peerDependencies: { guest: '^2' },
      peerDependenciesMeta: { guest: { optional: true } },
    })
    writeFileSync(join(source, 'package.json'), JSON.stringify(pkg))
    lock.packages.guest = [
      'guest@2.1.0',
      '',
      {},
      'sha512-' + Buffer.alloc(64, 1).toString('base64'),
    ]
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    const dir = join(root, 'consumer'),
      tarball = join(root, 'stub.tgz')
    mkdirSync(dir)
    packWorkspace(source, tarball)
    const manifest: PackageManifest = {
      name: 'consumer',
      dependencies: {},
      overrides: {},
    }
    await prepareLockedCanary(root, dir, manifest, [
      {
        name,
        version: String(pkg.version),
        tarball,
        sha256: createHash('sha256').update(readFileSync(tarball)).digest('hex'),
      },
    ])
    expect(manifest.devDependencies).toEqual({ guest: '2.1.0' })
    const isolated = JSON.parse(readFileSync(join(dir, 'bun.lock'), 'utf8'))
    expect(isolated.packages.guest).toEqual(lock.packages.guest)
    expect(isolated.workspaces[''].devDependencies).toEqual(manifest.devDependencies)
  })
})

test('the frozen canary installs a verified archive with the scope blocked and refuses altered bytes', async () => {
  await fixture(async (root) => {
    const dir = join(root, 'consumer')
    mkdirSync(dir)
    mkdirSync(join(root, 'artifacts'))
    const tarball = join(root, 'artifacts/thestralui-ui-1.0.0.tgz')
    packWorkspace(join(root, 'packages/ui'), tarball)
    const name = '@thestralui/ui'
    const artifact = {
      name,
      version: '1.0.0',
      tarball,
      sha256: createHash('sha256').update(readFileSync(tarball)).digest('hex'),
    }
    const manifest = {
      name: 'consumer-packed-g1',
      version: '1.0.0',
      private: true,
      dependencies: { [name]: 'file:' + tarball },
      overrides: { [name]: 'file:' + tarball },
    }
    await prepareLockedCanary(root, dir, manifest, [artifact])
    writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest))
    expect(readFileSync(join(dir, '.npmrc'), 'utf8')).toContain(
      '@thestralui:registry=https://registry.invalid/'
    )
    const lockPath = join(dir, 'bun.lock')
    const original = readFileSync(lockPath, 'utf8')
    const locked = JSON.parse(original)
    const path = relative(dir, tarball)
    const entry = name + '@' + path
    const integrity =
      'sha512-' + createHash('sha512').update(readFileSync(tarball)).digest('base64')
    expect(manifest.dependencies[name]).toBe('file:' + path)
    expect(manifest.overrides[name]).toBe('file:' + path)
    expect(locked.workspaces[''].dependencies).toEqual(manifest.dependencies)
    expect(locked.overrides).toEqual(manifest.overrides)
    expect(locked.packages).toEqual({ [name]: [entry, {}, integrity] })

    const install = () =>
      spawnSync(
        'bun',
        ['install', '--frozen-lockfile', '--offline', '--ignore-scripts'],
        {
          cwd: dir,
          encoding: 'utf8',
          env: {
            ...process.env,
            BUN_INSTALL_CACHE_DIR: join(root, 'cache'),
            BUN_CONFIG_REGISTRY: 'https://registry.invalid/',
          },
        }
      )
    // Start cold so an already linked package cannot hide a bad lockfile digest.
    locked.packages[name][2] = 'sha512-' + Buffer.alloc(64, 7).toString('base64')
    const corruptLock = JSON.stringify(locked)
    writeFileSync(lockPath, corruptLock)
    const rejected = install()
    expect(rejected.status, rejected.stderr).toBe(1)
    expect(rejected.stderr).toMatch(/integrity/i)
    writeFileSync(lockPath, original)
    const installed = install()
    expect(installed.status, installed.stderr).toBe(0)
    expect(readFileSync(lockPath, 'utf8')).toBe(original)
    expect(bunFixtureTree(dir)).toContain(entry)
    expect(
      JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json'), 'utf8'))
        .name
    ).toBe(name)
    expect(
      JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json'), 'utf8'))
        .version
    ).toBe(artifact.version)
    expect(
      JSON.parse(readFileSync(join(root, 'release-sbom.json'), 'utf8')).components
    ).toHaveLength(1)
    const canary = join(root, 'tests/packed-consumers/v3-canary')
    mkdirSync(canary, { recursive: true })
    mkdirSync(join(root, 'repo/ci/gates'), { recursive: true })
    writeFileSync(
      join(canary, 'package.json'),
      JSON.stringify({
        name: 'consumer',
        version: '1.0.0',
        private: true,
        dependencies: { [name]: 'workspace:*' },
      })
    )
    const canonical = join(root, 'repo/ci/gates/packed-canary.lock')
    writeFileSync(canonical, original)
    const clean = runFixtureGate(root, ['dependency-integrity'])
    expect(clean.status, clean.output).toBe(0)
    writeFileSync(canonical, corruptLock)
    const replaced = runFixtureGate(root, ['dependency-integrity'])
    expect(replaced.status, replaced.output).toBe(1)
    expect(replaced.output).toContain('Reviewed canary archive digest mismatch')
    locked.packages[name][2] = integrity
    locked.packages[name][0] = name + '@1.0.0'
    writeFileSync(canonical, JSON.stringify(locked))
    const substituted = runFixtureGate(root, ['dependency-integrity'])
    expect(substituted.status, substituted.output).toBe(1)
    expect(substituted.output).toContain('integrity-locked local archive')
    writeFileSync(tarball, 'changed bytes')
    await expect(prepareLockedCanary(root, dir, manifest, [artifact])).rejects.toThrow(
      'digest mismatch'
    )
  })
}, 30000)

test('resolved peers stay in the inventory while non-peer optional paths enforce runtime licences', async () => {
  await fixture(async (root, pkg, lock) => {
    const dependencies = { bridge: '1.0.0' }
    for (const [name, version, license, fields] of [
      ['bridge', '1.0.0', 'MIT', { optionalDependencies: { lightningcss: '1.33.0' } }],
      ['lightningcss', '1.33.0', 'MPL-2.0', {}],
    ] as const) {
      lock.packages[name] = [
        name + '@' + version,
        '',
        fields,
        'sha512-' + Buffer.alloc(64, 1).toString('base64'),
      ]
      const path = join(root, 'node_modules', name)
      mkdirSync(path, { recursive: true })
      writeFileSync(
        join(path, 'package.json'),
        JSON.stringify({ name, version, license })
      )
    }
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    const manifest = join(root, 'packages/ui/package.json')
    writeFileSync(manifest, JSON.stringify({ ...pkg, devDependencies: dependencies }))
    const before = runFixtureGate(root, ['production-sbom'])
    // Deliberately leave the workspace lock stale. The shipping manifest
    // controls the graph, including optional peers that have a resolution.
    writeFileSync(
      manifest,
      JSON.stringify({
        ...pkg,
        peerDependencies: dependencies,
        peerDependenciesMeta: { bridge: { optional: true } },
      })
    )
    const path = join(root, 'bom.json')
    const peer = runFixtureGate(root, ['production-sbom'], {
      ...process.env,
      THESTRALUI_SBOM_PATH: path,
    })
    expect(peer.status, peer.output).toBe(0)
    const bom = JSON.parse(readFileSync(path, 'utf8'))
    expect(bom.components).toContainEqual(
      expect.objectContaining({
        name: 'lightningcss',
        properties: [{ name: 'thestralui:license-scope', value: 'consumer' }],
        licenses: [{ license: { name: 'MPL-2.0' } }],
      })
    )
    writeFileSync(
      manifest,
      JSON.stringify({ ...pkg, dependencies, peerDependencies: dependencies })
    )
    const after = runFixtureGate(root, ['production-sbom'])
    proveGateRejection(
      'production-sbom',
      before,
      after,
      /published-runtime-license.*@thestralui\/ui -> bridge -> lightningcss/
    )
    expect(after.output).toContain('component-license')
  })
}, 30000)

test('production licences require every conjunct and a valid recorded choice', () => {
  expect(productionLicense('node-forge', '(BSD-3-Clause OR GPL-2.0)')).toBe(
    'BSD-3-Clause'
  )
  expect(productionLicense('@swc/core-darwin-x64', 'Apache-2.0 AND MIT')).toBe(
    'Apache-2.0 AND MIT'
  )
  for (const declaration of [
    'AGPL-3.0-only',
    'GPL-2.0',
    'MPL-2.0',
    'LGPL-3.0-or-later',
    'MIT AND GPL-2.0',
    'UNKNOWN',
  ]) {
    expect(productionLicense('lightningcss', declaration)).toBeUndefined()
    expect(productionLicense('@swc/core-darwin-x64', declaration)).toBeUndefined()
    expect(productionLicense('type-fest', declaration)).toBeUndefined()
  }
})

test('a platform binding needs the exact source-reviewed digest for missing metadata', () => {
  const label = '@yuku-analyzer/binding-darwin-arm64@0.6.1'
  const platform = JSON.parse(
    readFileSync(
      join(import.meta.dir, '../../repo/ci/gates/platform-licenses.json'),
      'utf8'
    )
  )
  expect(verifiedMit(label, platform[label].integrity)).toBe('MIT')
  expect(
    verifiedMit(label, 'sha512-' + Buffer.alloc(64, 1).toString('base64'))
  ).toBeUndefined()
  expect(verifiedMit('unreviewed@0.6.1', platform[label].integrity)).toBeUndefined()
})

test('licence gate follows the issuer when Bun swaps hoisted and nested versions', async () => {
  await fixture(async (root, pkg, lock) => {
    const integrity = 'sha512-' + Buffer.alloc(64, 1).toString('base64')
    const dependencies = { first: '1.0.0', second: '1.0.0' }
    writeFileSync(
      join(root, 'packages/ui/package.json'),
      JSON.stringify({ ...pkg, dependencies })
    )
    for (const [key, dir, version, fields] of [
      ['first', 'first', '1.0.0', { dependencies: { child: '1.0.0' } }],
      ['second', 'second', '1.0.0', { dependencies: { child: '2.0.0' } }],
      ['child', 'first/node_modules/child', '1.0.0', {}],
      ['second/child', 'child', '2.0.0', {}],
    ] as const) {
      const name = key.split('/').at(-1)!
      lock.packages[key] = [name + '@' + version, '', fields, integrity]
      const path = join(root, 'node_modules', dir)
      mkdirSync(path, { recursive: true })
      writeFileSync(
        join(path, 'package.json'),
        JSON.stringify({ name, version, license: 'MIT' })
      )
    }
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    const before = runFixtureGate(root, ['production-sbom'])
    rmSync(join(root, 'node_modules/first/node_modules/child/package.json'))
    const after = runFixtureGate(root, ['production-sbom'])
    proveGateRejection(
      'production-sbom',
      before,
      after,
      /Installed identity disagrees.*first -> child/
    )
  })
}, 30000)

test('production SBOM rejects an unclassified published package', async () => {
  await fixture(async (root, pkg, lock) => {
    const before = runFixtureGate(root, ['production-sbom'])
    const name = '@thestralui/unclassified'
    const added = { ...pkg, name }
    mkdirSync(join(root, 'packages/new'))
    writeFileSync(join(root, 'packages/new/package.json'), JSON.stringify(added))
    lock.workspaces['packages/new'] = added
    lock.packages[name] = [name + '@workspace:packages/new']
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    const after = runFixtureGate(root, ['production-sbom'])
    proveGateRejection(
      'production-sbom',
      before,
      after,
      /Unclassified published package.*@thestralui\/unclassified/
    )
  })
}, 30000)

test('production SBOM rejects a runtime LGPL path even when the same binary is allowed for tooling', async () => {
  await fixture(async (root, pkg, lock) => {
    const name = '@img/sharp-libvips-darwin-arm64'
    const version = '1.3.4'
    const source = join(root, 'node_modules', name)
    mkdirSync(source, { recursive: true })
    const binary = join(source, 'package.json')
    const setLicense = (license: string) =>
      writeFileSync(binary, JSON.stringify({ name, version, license }))
    setLicense('LGPL-3.0-or-later')
    lock.packages[name] = [
      name + '@' + version,
      '',
      {},
      'sha512-' + Buffer.alloc(64, 1).toString('base64'),
    ]
    const dependencies = { [name]: version }
    const tool = { ...pkg, name: '@thestralui/compiler', dependencies }
    mkdirSync(join(root, 'packages/tool'))
    writeFileSync(join(root, 'packages/tool/package.json'), JSON.stringify(tool))
    lock.workspaces['packages/tool'] = tool
    lock.packages[tool.name] = [tool.name + '@workspace:packages/tool']
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    const run = () => runFixtureGate(root, ['production-sbom'])
    const before = run()
    for (const license of ['GPL-3.0-only', 'AGPL-3.0-only']) {
      setLicense(license)
      proveGateRejection('production-sbom', before, run(), /published-tooling-license/)
    }
    setLicense('LGPL-3.0-or-later')
    writeFileSync(
      join(root, 'bun.lock'),
      JSON.stringify({
        ...lock,
        patchedDependencies: { [name + '@' + version]: 'local.patch' },
      })
    )
    proveGateRejection('production-sbom', before, run(), /published-tooling-license/)
    writeFileSync(join(root, 'bun.lock'), JSON.stringify(lock))
    writeFileSync(
      join(root, 'packages/ui/package.json'),
      JSON.stringify({ ...pkg, dependencies })
    )
    const after = run()
    proveGateRejection(
      'production-sbom',
      before,
      after,
      /published-runtime-license.*@thestralui\/ui -> @img\/sharp-libvips-darwin-arm64.*LGPL-3.0-or-later/
    )
  })
}, 30000)
