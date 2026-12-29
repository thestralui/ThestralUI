import { afterEach, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverWorkspaces } from './workspaces'
import { starterMap } from './starter-map'

const roots: string[] = []
function fixture(workspaces: string[] | { packages: string[] }) {
  const root = mkdtempSync(join(tmpdir(), 'workspace-discovery-'))
  roots.push(root)
  writeFileSync(join(root, 'package.json'), JSON.stringify({ workspaces }))
  function add(dir: string, name: string, isPrivate = false, fields = {}) {
    mkdirSync(join(root, dir), { recursive: true })
    writeFileSync(
      join(root, dir, 'package.json'),
      JSON.stringify({ name, private: isPrivate, ...fields })
    )
  }
  return { root, add }
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

test('discovers recursive and exact workspaces once and preserves independent lanes', () => {
  const { root, add } = fixture({
    packages: [
      './packages/**',
      'packages/core',
      'devtools/**/*',
      'apps/*',
      '!apps/isolated',
    ],
  })
  add('packages/core', 'thestralui/styling')
  add('packages/integrations/motion/motion', '@thestralui/motion')
  add('packages/core/dist', 'output')
  add('packages/core/node_modules/dep', 'dep')
  add('devtools/editor/npm/launcher', '@thestralui/lsp')
  add('devtools/editor/npm/macos', '@thestralui/lsp-darwin-arm64', true)
  add('devtools/editor/vscode', 'thestralui-language-service', true)
  add('apps/harness', 'harness', true)
  add('apps/isolated', 'isolated', true)
  add('apps/starters/nested', 'standalone', true)

  const packages = discoverWorkspaces(root)
  expect(packages.map(({ name, lane }) => [name, lane])).toEqual([
    ['harness', 'private'],
    ['@thestralui/lsp', 'lsp'],
    ['@thestralui/lsp-darwin-arm64', 'lsp'],
    ['thestralui-language-service', 'vscode'],
    ['thestralui/styling', 'regular'],
    ['@thestralui/motion', 'regular'],
  ])
  expect(packages[0]).toMatchObject({
    root: join(root, 'apps/harness'),
    relativeDir: 'apps/harness',
    private: true,
  })
  const all = discoverWorkspaces(root, { includeStandalone: true })
  expect(all.map((pkg) => pkg.name)).toContain('standalone')
})

test('fails closed on empty discovery, ambiguous names and malformed manifests', () => {
  const { root, add } = fixture(['packages/**/*', 'devtools/**/*'])
  expect(() => discoverWorkspaces(root)).toThrow('No workspace packages')
  add('devtools/compiler', 'library')
  add('packages/ui/types', 'library')
  expect(() => discoverWorkspaces(root)).toThrow('Duplicate workspace')
  writeFileSync(join(root, 'packages/ui/types/package.json'), '{')
  expect(() => discoverWorkspaces(root)).toThrow(SyntaxError)
})

test('maps standalone starters without adding their nested packages to the release', () => {
  const { root, add } = fixture(['packages/**/*', 'apps/*', 'apps/starters/remix'])
  add('packages/library/ui', 'thestralui')
  add('packages/library/config', 'thestralui/presets/v6')
  add('apps/starters/remix', '@thestralui/remix-starter', true, {
    dependencies: { thestralui: 'workspace:*' },
  })
  add('apps/starters/expo-next', 'expo-next-starter', true, {
    workspaces: ['apps/*', 'packages/*'],
    patchedDependencies: { 'example@1': 'repo/patches/example.patch' },
  })
  add('apps/starters/expo-next/apps/expo', 'expo-app', true, {
    dependencies: { design: 'workspace:*' },
  })
  add('apps/starters/expo-next/packages/design', 'design', true, {
    devDependencies: { 'thestralui/presets/v6': 'workspace:*' },
  })
  expect(discoverWorkspaces(root).map((pkg) => pkg.name)).toEqual([
    '@thestralui/remix-starter',
    'thestralui/presets/v6',
    'thestralui',
  ])
  expect(() => starterMap(root)).toThrow('Missing starter patch')
  mkdirSync(join(root, 'repo/patches'), { recursive: true })
  writeFileSync(join(root, 'repo/patches/example.patch'), 'patch')
  const { templates, manifests } = starterMap(root)
  expect(templates['expo-next']).toEqual({
    dir: 'apps/starters/expo-next',
    workspaceDirs: ['apps/expo', 'packages/design'],
    patches: ['repo/patches/example.patch'],
  })
  expect(manifests).toEqual({
    thestralui: 'packages/library/ui/package.json',
    'thestralui/presets/v6': 'packages/library/config/package.json',
  })
})

test('root globs admit new nested suites while preserving independent fixtures', async () => {
  const { workspaces } = await Bun.file(
    join(import.meta.dir, '../../package.json')
  ).json()
  const { root, add } = fixture(workspaces)
  add('tests/new-suite/nested/fixture', 'nested', true)
  add('tests/perf/zero-runtime', 'perf', true)
  add('tests/conformance/new-suite', 'conformance', true)
  add('tests/conformance/tailwind', 'tailwind', true)
  add('tests/conformance/web', 'web', true)
  add('devtools/cli/tests/package-migration/v2-control', 'control', true)
  expect(discoverWorkspaces(root).map((pkg) => pkg.name)).toEqual([
    'conformance',
    'nested',
    'perf',
  ])
  expect(discoverWorkspaces(root, { includeStandalone: true })).toHaveLength(6)
})
