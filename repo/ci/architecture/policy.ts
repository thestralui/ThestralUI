import type { Workspace } from '../../../ci/probes/architecture/project'
import inventory from './dependencies.json'
import retired from './retired.json'

// Existing manifests ship in tarballs. Until each package moves, map its current
// name to its principal responsibility here, keeping all split edges visible.
const previous = new Map<string, string>()
for (const [ring, names] of Object.entries({
  core: 'core animation-helpers calc create-system-font create-theme cubic-bezier-animator dom font font-size get-font-sized get-token helpers normalize-css-color shorthands simple-hash style-grammar',
  'content/presets': 'config config-v5 config-base',
  'content/themes': 'themes theme-base',
  'content/palettes': 'colors',
  'content/icons': 'local-icons',
  'platforms/web':
    'animations-css react-native-web react-native-web-internals react-native-web-lite next-theme',
  'platforms/native': 'native animations-react-native',
  'integrations/styling/tailwind': 'tailwind',
  'integrations/styling/nitro-style-engine': 'native-registry',
  'integrations/rendering/react-native-svg': 'react-native-svg',
  'integrations/overlay/floating-ui': 'floating',
  'integrations/motion/motion': 'animations-motion',
  'integrations/motion/reanimated': 'animations-reanimated',
  thestralui: 'glass',
  devtools:
    'babel-plugin-fully-specified build cli cli-color codemod-flat-values create-thestralui eslint-plugin generate-themes helpers-node language-service language-service-vscode native-bundle native-ci proxy-worm to-tailwind types',
  fixture:
    'config-default core-test monorepo-test test-design-system components-test text-test sandbox-ui timer vite-plugin-internal fake-react-native',
})) {
  for (const name of names.split(' ')) previous.set(name, ring)
}

export function owner({ dir, name }: Workspace) {
  if (dir.startsWith('packages/')) return dir.slice('packages/'.length)
  if (dir.startsWith('devtools/') || dir.startsWith('code/compiler/')) return 'devtools'
  if (!/^code\/(core|ui|packages)\/[^/]+$/.test(dir)) return 'fixture'
  if (name === 'thestralui') return name
  const id = name.replace(/^@thestralui\//, '')
  return previous.get(id) ?? (id.startsWith('font-') ? 'content/' + id : 'ui')
}

const reused = new Set([
  '@thestralui/core',
  '@thestralui/ui',
  '@thestralui/web',
  '@thestralui/native',
])
const removed = new Set(retired.map((id) => '@thestralui/' + id))

export function packageName(spec: string) {
  return spec
    .split('/')
    .slice(0, spec.startsWith('@') ? 2 : 1)
    .join('/')
}

export function legacy(spec: string) {
  return reused.has(spec) || removed.has(packageName(spec))
}

const toolInputs: Record<string, string[]> = inventory.toolInputs

// Match a named subpath before its parent package. In particular, the palette
// generator owns tailwindcss/colors while the Vite plugin owns the CSS imports.
export function allowsToolInput(path: string, spec: string) {
  const key = Object.hasOwn(toolInputs, spec) ? spec : packageName(spec)
  if (!Object.hasOwn(toolInputs, key)) return true
  const target = path.replace(/^code\/compiler\/vite-plugin\//, 'devtools/bundlers/vite/')
  return toolInputs[key].some((owner) =>
    owner.endsWith('/') ? target.startsWith(owner) : target === owner
  )
}

const internal: Record<string, string[]> = inventory.packages
const external: Record<string, string[]> = inventory.external

export function validOwner(ring: string) {
  return ring.startsWith('content/') || Object.hasOwn(external, ring)
}

export function allowsPackage(from: string, to: string) {
  if (to === 'fixture' || to === 'devtools') return false
  if (from === 'thestralui' || (from === to && !from.startsWith('integrations/')))
    return true
  const allowed = internal[from] ?? internal[from.split('/')[0]] ?? []
  return allowed.some((rule) =>
    rule.endsWith('*') ? to.startsWith(rule.slice(0, -1)) : rule === to
  )
}

export function allowsExternal(
  ring: string,
  spec: string,
  file: string,
  native: boolean,
  lazy: boolean
) {
  const pkg = packageName(spec)
  const manifest = file.endsWith('/package.json')
  if (
    spec.startsWith('react-native/Libraries/') ||
    spec.startsWith('react-native/src/')
  ) {
    if (ring === 'integrations/styling/nitro-style-engine') return true
    return (
      ring === 'platforms/native' &&
      file.endsWith('/input/pressability.ts') &&
      spec === 'react-native/Libraries/Pressability/usePressability'
    )
  }
  if (ring === 'platforms/web') {
    if (spec === 'node:async_hooks') return /\/server\/node[/.]/.test(file)
    if (spec === 'parse5')
      return (
        manifest || (lazy && /\/rendering\/document\/base-rewrite\.(d\.)?ts$/.test(file))
      )
  }
  if (ring.startsWith('integrations/')) {
    if (pkg === 'react-native' || /^@react-native\/normalize-colors?$/.test(pkg))
      return manifest || native
    if (external.integrations.includes(pkg)) return true
  }
  if (ring === 'integrations/system-ui/expo-modules' && manifest && pkg === 'expo')
    return true
  return (external[ring] ?? []).some((allowed) => allowed === pkg || allowed === spec)
}

// Files within the same package can still import against the UI dependency flow.
const layers = ['runtime', 'styling', 'hooks', 'behaviors', 'components']
export function uiLayer(path: string) {
  return layers.indexOf(path.match(/\/(?:src|types)\/([^/]+)\//)?.[1] ?? '')
}
