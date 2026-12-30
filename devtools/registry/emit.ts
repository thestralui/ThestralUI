import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  outDir,
  repoRoot,
  registryName,
  registryHomepage,
  driftConsumers,
  skinPackagePath,
} from './config'
import { copySkins } from './copy'
import { buildItem, renderConsumerCopy, type Skin } from './core'
import { discoverSkins } from './manifests'
import { validateRegistry } from './validate'
import type { StateTables } from './states-derive'
import type { Registry, RegistryItem } from './types'
// The registry can derive states before any workspace is built.
import {
  stateToModifier,
  stateNames,
  stateToSelector,
} from '../../packages/integrations/styling/tailwind/src/states'

const JSON_INDENT = 2

const a1StateTables: StateTables = {
  modifiers: stateToModifier,
  allStates: stateNames,
  selectors: stateToSelector,
}

export async function buildRegistry(
  stateTables: StateTables = a1StateTables
): Promise<{ registry: Registry; skins: Skin[] }> {
  const entries = await discoverSkins()
  if (!entries.length) throw new Error('No registry manifests found')
  const skins = copySkins(entries)
  const skinBases = new Set(skins.map(({ base }) => base))
  const items = skins.map((skin) => buildItem(skin, skinBases, stateTables))
  const registry: Registry = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: registryName,
    homepage: registryHomepage,
    items,
  }
  const errs = validateRegistry(registry)
  if (errs.length) {
    throw new Error(`generated registry is not shadcn-valid:\n  ${errs.join('\n  ')}`)
  }
  return { registry, skins }
}

function itemJson(item: RegistryItem): string {
  return JSON.stringify(item, null, JSON_INDENT) + '\n'
}

// the registry index lists items WITHOUT the (large) files payload — each item's
// full payload lives in r/<name>.json, matching how shadcn serves registries.
function indexJson(registry: Registry): string {
  const slim: Registry = {
    ...registry,
    items: registry.items.map(({ files: _files, ...rest }) => rest),
  }
  return JSON.stringify(slim, null, JSON_INDENT) + '\n'
}

// write registry.json + r/<name>.json into `dir`.
export function writeRegistryTo(dir: string, registry: Registry): void {
  const rDir = join(dir, 'r')
  // regenerate cleanly so deleted skins don't leave stale item json behind
  if (existsSync(rDir)) rmSync(rDir, { recursive: true })
  mkdirSync(rDir, { recursive: true })
  writeFileSync(join(dir, 'registry.json'), indexJson(registry))
  for (const item of registry.items) {
    writeFileSync(join(rDir, `${item.name}.json`), itemJson(item))
  }
}

export async function writeRegistry(): Promise<Registry> {
  const { registry } = await buildRegistry()
  mkdirSync(outDir, { recursive: true })
  writeRegistryTo(outDir, registry)
  return registry
}

type PackageExport =
  | string
  | {
      types: string
      'thestralui-compiler': { import: string; require: string; default: string }
      'react-native': string
      browser: string
      module: string
      import: string
      require: string
      default: string
    }

export function buildSkinPackageExports(skins: Skin[]): Record<string, PackageExport> {
  const { exports: routes } = JSON.parse(readFileSync(skinPackagePath, 'utf8'))
  return Object.fromEntries(
    // Registry support files ship beside their consumers, without adding
    // npm subpaths. Every TSX skin still has a public package entry.
    skins
      .filter(({ file }) => file.endsWith('.tsx'))
      .map(({ base }) => {
        const subpath = base.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
        const route = `./${subpath}`
        const shared = `./types/entries/${subpath}.js`
        if (typeof routes[route] !== 'object') return [route, shared]
        const web = `./dist/esm/entries/${subpath}.mjs`
        return [
          route,
          {
            types: `./types/entries/${subpath}.d.ts`,
            'thestralui-compiler': {
              import: web,
              require: web,
              default: web,
            },
            'react-native': `./dist/esm/entries/${subpath}.native.js`,
            browser: web,
            module: web,
            import: web,
            require: web,
            default: web,
          },
        ]
      })
  )
}

// A registry skin is a standalone entry that imports a .skin module. Text is
// a built-in typography view with no registry manifest.
function pointsAtSkin(subpath: string, target: unknown): boolean {
  if (subpath === './text' || subpath === '.') return false
  const file =
    typeof target === 'string'
      ? target
      : target && typeof target === 'object' && 'types' in target
        ? target.types
        : null
  if (typeof file !== 'string') return false
  const entry = file.match(/^\.\/types\/entries\/([^/]+)\.(?:d\.ts|js)$/)?.[1]
  if (!entry) return false
  const source = join(repoRoot, 'packages/thestralui/src/entries', entry + '.ts')
  return existsSync(source) && /\.skin['"]/.test(readFileSync(source, 'utf8'))
}

export function checkSkinPackageExports(skins: Skin[]): string[] {
  const pkg = JSON.parse(readFileSync(skinPackagePath, 'utf8'))
  const actual = pkg.exports ?? {}
  const expected = buildSkinPackageExports(skins)
  const issues: string[] = []

  for (const [subpath, target] of Object.entries(expected)) {
    if (JSON.stringify(actual[subpath]) !== JSON.stringify(target)) {
      issues.push(`${subpath} is missing or stale`)
    }
  }
  for (const [subpath, target] of Object.entries(actual)) {
    if (pointsAtSkin(subpath, target) && !(subpath in expected)) {
      issues.push(`${subpath} points to a skin that no longer exists`)
    }
  }
  return issues
}

type DriftEntry = {
  consumer: string
  skin: string
  path: string // repo-relative
  status: 'ok' | 'drift' | 'missing'
}

// compare every consumer's checked-in copy against what the skin source would generate.
// read-only: never mutates consumer files.
export async function checkDrift(): Promise<DriftEntry[]> {
  const { skins } = await buildRegistry()
  const entries: DriftEntry[] = []
  for (const consumer of driftConsumers) {
    for (const skin of skins) {
      const abs = join(repoRoot, consumer.dir, consumer.filename(skin.base))
      const rel = relative(repoRoot, abs)
      if (!existsSync(abs)) {
        entries.push({
          consumer: consumer.key,
          skin: skin.base,
          path: rel,
          status: 'missing',
        })
        continue
      }
      const expected = renderConsumerCopy(skin, consumer.displayNamePrefix)
      const actual = readFileSync(abs, 'utf8')
      entries.push({
        consumer: consumer.key,
        skin: skin.base,
        path: rel,
        status: actual === expected ? 'ok' : 'drift',
      })
    }
  }
  return entries
}

// unified-ish first-divergence diff for reporting (kept tiny; the CI log just
// needs to point a human at the drifted file + first differing line).
export function firstDivergence(expected: string, actual: string): string {
  const e = expected.split('\n')
  const a = actual.split('\n')
  const n = Math.max(e.length, a.length)
  for (let i = 0; i < n; i++) {
    if (e[i] !== a[i]) {
      return [
        `  first diff at line ${i + 1}:`,
        `    source:   ${e[i] ?? '<none>'}`,
        `    consumer: ${a[i] ?? '<none>'}`,
      ].join('\n')
    }
  }
  return ''
}

// write generated copies into a consumer's REAL files. only runs for consumers
// flagged writeAuthorized (held until the skin source lands + campaign sign-off).
export async function writeConsumers(): Promise<string[]> {
  const { skins } = await buildRegistry()
  const written: string[] = []
  for (const consumer of driftConsumers.filter((c) => c.writeAuthorized)) {
    mkdirSync(join(repoRoot, consumer.dir), { recursive: true })
    for (const skin of skins) {
      const abs = join(repoRoot, consumer.dir, consumer.filename(skin.base))
      writeFileSync(abs, renderConsumerCopy(skin, consumer.displayNamePrefix))
      written.push(relative(repoRoot, abs))
    }
  }
  return written
}
