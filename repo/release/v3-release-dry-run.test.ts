import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, test } from 'bun:test'

import {
  assertInstalledPackagesAreIsolated,
  assertInternalDependenciesArePacked,
  assertSafeTarInventory,
  auditExtractedPackage,
  createIsolatedCanaryManifest,
  createTemporaryPackManifest,
  DEFAULT_DELETED_PACKAGE_REFS,
  discoverPublicWorkspacePackages,
  expandInternalPackageClosure,
  exportSpecifiers,
  hasRuntimeExport,
  npmPackFilename,
  packagesForChangedPaths,
  publishCommand,
  publishCommandsForRequested,
  stableJson,
  topologicalPackageOrder,
  withWorkspaceVersion,
  withWorkspaceVersionOverrides,
  type PackageManifest,
  type WorkspacePackage,
} from './v3-release-dry-run-lib'

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((dir) => rm(dir, { recursive: true, force: true }))
  )
})

function workspacePackage(
  name: string,
  relativeDir: string,
  dependencies: Record<string, string> = {}
): WorkspacePackage {
  const manifest = { name, version: '3.0.0-beta.0', dependencies }
  return {
    name,
    version: manifest.version,
    dir: `/repo/${relativeDir}`,
    relativeDir,
    manifest,
  }
}

async function fixturePackage(manifest: PackageManifest, files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), 'g1-audit-test-'))
  temporaryDirectories.push(root)
  await writeFile(join(root, 'package.json'), stableJson(manifest))
  for (const [file, content] of Object.entries(files)) {
    await mkdir(join(root, file, '..'), { recursive: true })
    await writeFile(join(root, file), content)
  }
  return root
}

describe('G1 package selection', () => {
  const packages = [
    workspacePackage('@thestralui/presets', 'packages/content/presets'),
    workspacePackage('@thestralui/web', 'packages/platforms/web', {
      '@thestralui/presets': 'workspace:*',
    }),
    workspacePackage('@thestralui/core', 'packages/core', {
      '@thestralui/web': 'workspace:*',
    }),
    workspacePackage('thestralui', 'packages/thestralui', {
      '@thestralui/core': 'workspace:*',
    }),
  ]

  test('preserves semantic package export condition order', () => {
    const manifest = {
      exports: {
        '.': {
          import: './dist/esm/index.mjs',
          require: './dist/cjs/index.cjs',
          default: './dist/cjs/index.cjs',
        },
      },
    }

    expect(Object.keys(JSON.parse(stableJson(manifest)).exports['.'])).toEqual([
      'import',
      'require',
      'default',
    ])
  })

  test('uses declared subpaths for a package without a root export', () => {
    expect(
      exportSpecifiers({
        name: '@thestralui/presets',
        exports: {
          './package.json': './package.json',
          './v6': {
            types: './types/v6.d.ts',
            import: './dist/esm/v6.mjs',
            require: './dist/cjs/v6.cjs',
          },
        },
      })
    ).toEqual(['@thestralui/presets/v6'])
  })

  test('derives changed package roots and expands their internal tarball closure', () => {
    const changed = packagesForChangedPaths(packages, [
      'packages/core/src/index.tsx',
      'plans/v3-evolution.md',
    ])
    expect(changed.map(({ name }) => name)).toEqual(['@thestralui/core'])
    const closure = expandInternalPackageClosure(
      packages,
      changed.map(({ name }) => name)
    )
    expect(closure.map(({ name }) => name)).toEqual([
      '@thestralui/core',
      '@thestralui/presets',
      '@thestralui/web',
    ])
    expect(topologicalPackageOrder(closure).map(({ name }) => name)).toEqual([
      '@thestralui/presets',
      '@thestralui/web',
      '@thestralui/core',
    ])
  })

  test('adds every internal canary dependency to the staged closure', () => {
    const closure = expandInternalPackageClosure(packages, ['@thestralui/web'], {
      name: 'g0-canary',
      dependencies: { thestralui: 'workspace:*' },
    })
    expect(closure.map(({ name }) => name)).toEqual([
      '@thestralui/core',
      '@thestralui/presets',
      '@thestralui/web',
      'thestralui',
    ])
  })

  test('applies a preview version without mutating workspace manifests', () => {
    const versioned = withWorkspaceVersion(packages, '3.0.0-beta.1')
    expect(versioned.every((pkg) => pkg.version === '3.0.0-beta.1')).toBe(true)
    expect(versioned.every((pkg) => pkg.manifest.version === '3.0.0-beta.1')).toBe(true)
    expect(packages.every((pkg) => pkg.version === '3.0.0-beta.0')).toBe(true)
    expect(versioned[0]).not.toBe(packages[0])
    expect(versioned[0]?.manifest).not.toBe(packages[0]?.manifest)
  })

  test('overrides skipped dependency versions without mutating workspace manifests', () => {
    const versioned = withWorkspaceVersionOverrides(
      withWorkspaceVersion(packages, '3.0.0-beta.2'),
      new Map([['@thestralui/presets', '3.0.0-beta.1']])
    )
    expect(versioned.find(({ name }) => name === '@thestralui/presets')?.version).toBe(
      '3.0.0-beta.1'
    )
    expect(versioned.find(({ name }) => name === '@thestralui/web')?.version).toBe(
      '3.0.0-beta.2'
    )
    expect(packages.every((pkg) => pkg.version === '3.0.0-beta.0')).toBe(true)
  })

  test('discovers a public workspace package whose directory is named types', async () => {
    const root = await mkdtemp(join(tmpdir(), 'g1-discovery-test-'))
    temporaryDirectories.push(root)
    const packageDir = join(root, 'packages/types')
    await mkdir(packageDir, { recursive: true })
    await writeFile(
      join(packageDir, 'package.json'),
      stableJson({ name: '@thestralui/fixture-types', version: '3.0.0-beta.0' })
    )

    await expect(discoverPublicWorkspacePackages(root)).resolves.toMatchObject([
      {
        name: '@thestralui/fixture-types',
        relativeDir: 'packages/types',
      },
    ])
  })
})

describe('G1 temporary manifests', () => {
  test('rewrites only the cloned manifest and preserves workspace range intent', () => {
    const source: PackageManifest = {
      name: '@thestralui/example',
      version: '3.0.0-beta.0',
      dependencies: { '@thestralui/core': 'workspace:^' },
      peerDependencies: { '@thestralui/web': 'workspace:*' },
    }
    const original = structuredClone(source)
    const output = createTemporaryPackManifest(
      source,
      new Map([
        ['@thestralui/core', '3.0.0-beta.0'],
        ['@thestralui/web', '3.0.0-beta.0'],
      ]),
      '/repo',
      'packages/example'
    )
    expect(output.dependencies).toEqual({ '@thestralui/core': '^3.0.0-beta.0' })
    expect(output.peerDependencies).toEqual({ '@thestralui/web': '3.0.0-beta.0' })
    expect(output).not.toHaveProperty('publishConfig')
    expect(output.repository).toEqual({
      type: 'git',
      url: 'git+https://github.com/thestralui/ThestralUI.git',
      directory: 'packages/example',
    })
    expect(source).toEqual(original)
    expect(JSON.stringify(output)).not.toContain('workspace:')
  })

  test('scopes legacy names and preserves their import keys through registry aliases', () => {
    const packed = createTemporaryPackManifest(
      {
        name: 'thestralui-loader',
        publishConfig: { access: 'public', registry: 'https://registry.npmjs.org' },
        dependencies: { thestralui: 'workspace:~', react: '^19' },
        peerDependencies: { thestralui: '>=3' },
      },
      new Map([['thestralui', '4.0.0']]),
      '/repo',
      'devtools/bundlers/webpack'
    )
    expect(packed.name).toBe('@thestralui/thestralui-loader')
    expect(packed.publishConfig).toEqual({})
    expect(packed.dependencies).toEqual({
      thestralui: 'npm:@thestralui/thestralui@~4.0.0',
      react: '^19',
    })
    expect(packed.peerDependencies?.thestralui).toBe('npm:@thestralui/thestralui@>=3')
  })

  test('normalizes bin metadata while preserving V3 executable targets', () => {
    const unscopedCliSource: PackageManifest = {
      name: 'sample-cli',
      version: '3.0.0-beta.0',
      bin: 'dist/cli.mjs',
    }
    const nativeCiSource: PackageManifest = {
      name: '@thestralui/native-ci',
      version: '3.0.0-beta.0',
      bin: './dist/cli.mjs',
    }
    const cliSource: PackageManifest = {
      name: '@thestralui/cli',
      version: '3.0.0-beta.0',
      bin: {
        tama: './dist/index.cjs',
        thestralui: './dist/index.cjs',
      },
    }
    const unscopedCliOriginal = structuredClone(unscopedCliSource)
    const nativeCiOriginal = structuredClone(nativeCiSource)
    const cliOriginal = structuredClone(cliSource)
    const normalize = (source: PackageManifest, directory: string) =>
      createTemporaryPackManifest(source, new Map(), '/repo', directory)

    expect(normalize(unscopedCliSource, 'devtools/sample-cli').bin).toEqual({
      'sample-cli': 'dist/cli.mjs',
    })
    expect(normalize(nativeCiSource, 'devtools/native-ci').bin).toEqual({
      'native-ci': 'dist/cli.mjs',
    })
    expect(normalize(cliSource, 'devtools/cli').bin).toEqual({
      tama: 'dist/index.cjs',
      thestralui: 'dist/index.cjs',
    })
    expect(unscopedCliSource).toEqual(unscopedCliOriginal)
    expect(nativeCiSource).toEqual(nativeCiOriginal)
    expect(cliSource).toEqual(cliOriginal)
  })

  test('does not confuse a removed package with a longer live package name', () => {
    expect(() =>
      createTemporaryPackManifest(
        {
          name: '@thestralui/example',
          version: '3.0.0-beta.0',
          dependencies: { [DEFAULT_DELETED_PACKAGE_REFS[0] + 'on-next']: '2.4.6' },
        },
        new Map(),
        '/repo',
        'packages/example'
      )
    ).not.toThrow()
  })

  test('rejects local paths, unresolved workspaces, deleted packages, and unstaged internals', () => {
    expect(() =>
      createTemporaryPackManifest(
        { name: 'bad', version: '1.0.0', dependencies: { x: 'file:/repo/x' } },
        new Map(),
        '/repo',
        'packages/example'
      )
    ).toThrow(/local path/)
    expect(() =>
      createTemporaryPackManifest(
        { name: 'bad', version: '1.0.0', dependencies: { x: 'workspace:*' } },
        new Map(),
        '/repo',
        'packages/example'
      )
    ).toThrow(/unresolved workspace/)
    for (const deletedPackage of DEFAULT_DELETED_PACKAGE_REFS) {
      expect(() =>
        createTemporaryPackManifest(
          {
            name: 'bad',
            version: '1.0.0',
            dependencies: { [deletedPackage]: '1.0.0' },
          },
          new Map(),
          '/repo',
          'packages/example'
        )
      ).toThrow(/deleted/)
    }
    expect(() =>
      assertInternalDependenciesArePacked(
        {
          name: '@thestralui/example',
          dependencies: { '@thestralui/core': '3.0.0-beta.0' },
        },
        new Set(['@thestralui/example'])
      )
    ).toThrow(/outside staged tarballs/)
  })

  test('rewrites copied canary dependencies exclusively to tarball paths', () => {
    const manifest = createIsolatedCanaryManifest(
      {
        name: 'g0',
        packageManager: 'bun@1.3.9',
        workspaces: ['packages/*'],
        scripts: { 'g0:web': 'playwright test', 'g0:native': 'expo export' },
        dependencies: { '@thestralui/core': 'workspace:*', react: '19.1.0' },
      },
      [{ name: '@thestralui/core', tarball: '/tmp/core.tgz' }],
      new Set(['@thestralui/core'])
    )
    expect(manifest.workspaces).toBeUndefined()
    expect(manifest.packageManager).toBeUndefined()
    expect(manifest.dependencies).toEqual({
      '@thestralui/core': 'file:/tmp/core.tgz',
      react: '19.1.0',
    })
    expect(manifest.overrides).toEqual({
      '@thestralui/core': 'file:/tmp/core.tgz',
    })
    expect(JSON.stringify(manifest)).not.toContain('workspace:')
  })
})

describe('G1 tarball audits', () => {
  test('distinguishes type-only packages from runtime packages', () => {
    expect(hasRuntimeExport({ exports: { '.': { types: './types.ts' } } })).toBe(false)
    expect(
      hasRuntimeExport({
        exports: { '.': { types: './types.d.ts', import: './index.mjs' } },
      })
    ).toBe(true)
    // packages self-export ./package.json as metadata. counting that string as a
    // runtime entry makes a type-only package look runtime-capable, and the esm
    // probe then demands a main it deliberately does not have.
    expect(
      hasRuntimeExport({
        exports: {
          './package.json': './package.json',
          '.': { types: './src/index.d.ts' },
        },
      })
    ).toBe(false)
    expect(
      hasRuntimeExport({
        exports: {
          './package.json': './package.json',
          '.': { types: './src/index.d.ts', default: './index.js' },
        },
      })
    ).toBe(true)
  })

  test('declares native runtime integrations with required and optional peer intent', async () => {
    const manifest = async (path: string) =>
      JSON.parse(
        await readFile(
          new URL('../../packages/' + path + '/package.json', import.meta.url),
          'utf8'
        )
      )
    const native = await manifest('platforms/native')
    expect(native.peerDependencies.react).toBe('>=19')
    expect(native.peerDependenciesMeta?.react).toBeUndefined()
    for (const [name, owner, pin] of [
      ['react-native', 'platforms/native', '0.88.0'],
      ['burnt', 'integrations/system-ui/burnt', '^0.13.0'],
      ['react-native-gesture-handler', 'integrations/input/gesture-handler', '3.3.0'],
      [
        'react-native-safe-area-context',
        'integrations/environment/safe-area-context',
        '5.10.1',
      ],
      ['react-native-teleport', 'integrations/overlay/teleport', '^1.0.0'],
      ['@expo/ui', 'integrations/system-ui/expo-ui', '~58.0.20'],
      ['zeego', 'integrations/system-ui/zeego', '^3.0.0'],
    ] as const) {
      const pkg = await manifest(owner)
      expect(pkg.peerDependencies[name], owner).toBe(
        name === 'react-native' ? '>=0.81.0' : '*'
      )
      expect(pkg.peerDependenciesMeta[name], owner).toEqual({ optional: true })
      expect(pkg.devDependencies[name], owner).toBe(pin)
    }
    // No native package import requires the app's keyboard controller,
    // worklets or its separate browser implementation anymore.
    for (const peer of [
      'react-native-keyboard-controller',
      'react-native-worklets-core',
      'react-native-web',
    ]) {
      expect(native.peerDependencies[peer]).toBeUndefined()
      expect(native.dependencies?.[peer]).toBeUndefined()
    }
    const harness = await manifest('../apps/harness')
    expect(harness.dependencies['react-native-web']).toBe('~0.21.4')
    expect(harness.dependencies['react-native-keyboard-controller']).toBe('1.22.7')
  })

  test('accepts a minimal inventory and rejects tests, fixtures, cache, and unsafe paths', () => {
    expect(
      assertSafeTarInventory(['package/package.json', 'package/dist/index.mjs'])
    ).toEqual(['package/dist/index.mjs', 'package/package.json'])
    for (const entry of [
      'package/tests/a.test.ts',
      'package/dist/fixture.test-d.mjs',
      'package/types/component.test.d.ts',
      'package/fixtures/app.tsx',
      'package/.turbo/cache.bin',
      '/absolute/package.json',
      'package/../escape',
    ]) {
      expect(() => assertSafeTarInventory(['package/package.json', entry])).toThrow()
    }
  })

  test('accepts declared built imports and present exports', async () => {
    const manifest: PackageManifest = {
      name: '@thestralui/example',
      version: '3.0.0-beta.0',
      main: './dist/index.cjs',
      module: './dist/index.mjs',
      types: './types/index.d.ts',
      exports: {
        '.': {
          types: './types/index.d.ts',
          import: './dist/index.mjs',
          require: './dist/index.cjs',
        },
      },
      peerDependencies: { react: '>=19' },
    }
    const root = await fixturePackage(manifest, {
      'dist/index.cjs': `require('react')`,
      'dist/index.mjs': `import React from 'react'; export { React }; console.info("ThestralUIProvider from 'thestralui'", 'workspace:*')`,
      'types/index.d.ts': `export declare const ok: true`,
    })
    await expect(auditExtractedPackage(root, '/repo')).resolves.toBeUndefined()
    expect(exportSpecifiers(manifest)).toEqual(['@thestralui/example'])
  })

  test('accepts a live package whose name extends a deleted package name', async () => {
    const root = await fixturePackage(
      {
        name: '@thestralui/example',
        version: '3.0.0-beta.0',
        dependencies: { [DEFAULT_DELETED_PACKAGE_REFS[0] + 'on-next']: '2.4.6' },
      },
      { 'dist/index.mjs': `import '${DEFAULT_DELETED_PACKAGE_REFS[0]}on-next'` }
    )
    await expect(auditExtractedPackage(root, '/repo')).resolves.toBeUndefined()
  })

  test('ignores import examples embedded in published prompt strings', async () => {
    const root = await fixturePackage(
      { name: '@thestralui/example', version: '3.0.0-beta.0' },
      {
        'dist/index.cjs':
          "const prompt = `\\nimport { View } from '@thestralui/tailwind'\\n`; module.exports = prompt",
      }
    )
    await expect(auditExtractedPackage(root, '/repo')).resolves.toBeUndefined()
  })

  test('rejects recursive workspace refs, deleted refs, source-only imports, missing exports, and undeclared deps', async () => {
    const cases: Array<[PackageManifest, Record<string, string>, RegExp]> = [
      [
        { name: 'bad', version: '1.0.0', custom: { value: 'workspace:*' } },
        {},
        /workspace/,
      ],
      ...DEFAULT_DELETED_PACKAGE_REFS.map(
        (deletedPackage) =>
          [
            { name: 'bad', version: '1.0.0' },
            { 'dist/index.mjs': `import '${deletedPackage}'` },
            /deleted/,
          ] as [PackageManifest, Record<string, string>, RegExp]
      ),
      [
        { name: 'bad', version: '1.0.0' },
        { 'dist/index.mjs': `import '@thestralui/core/src/config'` },
        /source-only/,
      ],
      [
        { name: 'bad', version: '1.0.0', exports: { '.': './dist/missing.mjs' } },
        {},
        /missing/,
      ],
      [
        { name: 'bad', version: '1.0.0' },
        { 'dist/index.cjs': `require('left-pad')` },
        /undeclared/,
      ],
    ]
    for (const [manifest, files, error] of cases) {
      const root = await fixturePackage(manifest, files)
      await expect(auditExtractedPackage(root, '/repo')).rejects.toThrow(error)
    }
  })
})

describe('G1 isolation and preview', () => {
  test('reads npm pack artifacts from npm 11 and npm 12 output', () => {
    expect(npmPackFilename(JSON.stringify([{ filename: 'package-1.0.0.tgz' }]))).toBe(
      'package-1.0.0.tgz'
    )
    expect(
      npmPackFilename(JSON.stringify({ package: { filename: 'package-1.0.0.tgz' } }))
    ).toBe('package-1.0.0.tgz')
  })

  test('rejects installed packages resolving to the workspace', () => {
    expect(() =>
      assertInstalledPackagesAreIsolated(
        '/tmp/g1/consumer',
        new Map([['@thestralui/core', '/repo/packages/core']]),
        '/repo'
      )
    ).toThrow(/outside isolated consumer/)
    expect(() =>
      assertInstalledPackagesAreIsolated(
        '/tmp/g1/consumer',
        new Map([['@thestralui/core', '/tmp/g1/consumer/node_modules/@thestralui/core']]),
        '/repo'
      )
    ).not.toThrow()
  })

  test('prints an exact owner-gated publish command without executing it', () => {
    expect(
      publishCommand(
        { name: '@thestralui/core', tarball: "/tmp/g1 artifacts/core's.tgz" },
        'beta'
      )
    ).toBe(
      `npm publish '/tmp/g1 artifacts/core'\\''s.tgz' --registry 'https://npm.pkg.github.com' --access restricted --tag 'beta'`
    )
  })

  test('publishes requested artifacts but retains dependency-closure audit artifacts', () => {
    const artifacts = [
      { name: '@thestralui/core', tarball: '/tmp/core.tgz' },
      { name: '@thestralui/web', tarball: '/tmp/web.tgz' },
    ]
    expect(
      publishCommandsForRequested(artifacts, new Set(['@thestralui/core']), 'beta')
    ).toEqual([
      "npm publish '/tmp/core.tgz' --registry 'https://npm.pkg.github.com' --access restricted --tag 'beta'",
    ])
  })
})
