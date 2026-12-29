import { join } from 'node:path'

// repo root (this file is devtools/registry/config.ts)
export const repoRoot = join(import.meta.dirname, '../..')

export const skinSourceRoot = join(repoRoot, 'packages/ui/src/components')
export const skinPackagePath = join(repoRoot, 'packages/thestralui/package.json')

// where generated registry artifacts are written (checked in, served in CI)
export const outDir = join(repoRoot, 'repo/release/registry/json')

// registry index metadata
export const registryName = 'thestralui'
export const registryHomepage = 'https://github.com/roopism/thestralUI'

// target path prefix for installed skin files inside a consumer app. shadcn
// `registry:ui` items default to the app's ui dir; we pin an explicit,
// thestralui-namespaced target so the installer is unambiguous on web AND expo.
export const installTargetDir = 'components/thestralui'

// import specifiers that are PEER responsibilities of the consuming app, not
// npm deps shadcn installs per-item. excluded from derived `dependencies`.
export const providedPeers = new Set(['react', 'react-dom', 'react-native'])

// The shipped copy uses bare display names. Downstream site and canary
// copies have their own display name prefix.
export const canonicalDisplayNamePrefix = ''

type DriftConsumer = {
  key: string
  // styled() displayName: prefix this consumer uses
  displayNamePrefix: string
  // directory holding the consumer's copies, relative to repo root
  dir: string
  // filename for a given skin basename (e.g. 'Button' -> 'Button.tsx')
  filename: (skinBase: string) => string
  // Only the blank fixture apps are generator-owned.
  writeAuthorized: boolean
}

export const driftConsumers: DriftConsumer[] = [
  {
    key: 'site',
    displayNamePrefix: 'Site',
    dir: 'apps/docs-site/components',
    filename: (b) => `${b}.tsx`,
    writeAuthorized: false,
  },
  {
    key: 'v3-canary',
    displayNamePrefix: 'Canary',
    dir: 'tests/packed-consumers/v3-canary/src/components',
    filename: (b) => `${b}.tsx`,
    writeAuthorized: false,
  },
  // the blank CI apps consume the exact SHIPPED registry copy (neutral names).
  // these are generator-owned, so writes are authorized: the committed copies
  // ARE the install output, kept honest by the drift check.
  {
    key: 'ci-blank-web',
    displayNamePrefix: '',
    dir: 'tests/registry/blank-web/components/thestralui',
    filename: (b) => `${b}.tsx`,
    writeAuthorized: true,
  },
  {
    key: 'ci-blank-expo',
    displayNamePrefix: '',
    dir: 'tests/registry/blank-expo/components/thestralui',
    filename: (b) => `${b}.tsx`,
    writeAuthorized: true,
  },
]
