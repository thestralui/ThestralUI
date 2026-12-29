import type { Workspace } from '../../../ci/probes/architecture/project'
import inventory from './dependencies.json'
import retired from './retired.json'

export function owner({ dir }: Workspace) {
  if (dir.startsWith('packages/')) return dir.slice('packages/'.length)
  if (dir.startsWith('devtools/')) return 'devtools'
  return 'fixture'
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
  return toolInputs[key].some((owner) =>
    owner.endsWith('/') ? path.startsWith(owner) : path === owner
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
    if (ring === 'integrations/styling/nitro-style-engine') return native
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
  return layers.indexOf(path.match(/\/(?:src|types)\/([^/]+)(?:\/|$)/)?.[1] ?? '')
}
