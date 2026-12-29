import { basename } from 'node:path'
import { installTargetDir, canonicalDisplayNamePrefix } from './config'
import { copySkins } from './copy'
import { classifyDependencies } from './deps'
import { discoverSkins, type SkinEntry } from './manifests'
import { deriveStates, type StateTables } from './states-derive'
import type { RegistryItem, RegistryFile } from './types'

export type Skin = SkinEntry & { source: string }

export async function loadSkin(base: string): Promise<Skin> {
  const entries = await discoverSkins()
  const entry = entries.find((skin) => skin.base === base)
  if (!entry) throw Error(`Missing registry skin: ${base}`)
  return copySkins(entries, [entry])[0]
}

// Consumer copies can customize the styled component's display name.
export function reprefixDisplayNames(source: string, from: string, to: string): string {
  if (from === to) return source
  if (from) {
    // replace `displayName: 'From<X>'` -> `displayName: 'To<X>'`
    const re = new RegExp(`(displayName:\\s*['"])${from}([A-Za-z0-9_]*)(['"])`, 'g')
    return source.replace(re, (_all, pre, rest, post) => `${pre}${to}${rest}${post}`)
  }
  // from === '' : prepend `to` to component-identity names (start uppercase)
  const re = /(displayName:\s*['"])([A-Z][A-Za-z0-9_]*)(['"])/g
  return source.replace(re, (_all, pre, ident, post) => `${pre}${to}${ident}${post}`)
}

// a downstream consumer copy uses that consumer's own name prefix.
export function renderConsumerCopy(skin: Skin, consumerPrefix: string): string {
  return reprefixDisplayNames(skin.source, canonicalDisplayNamePrefix, consumerPrefix)
}

// map a relative import in a skin to a sibling skin base, if it is one.
function siblingSkinBase(spec: string, skinBases: Set<string>): string | null {
  if (!/^\.\/[^/]+$/.test(spec)) return null
  const b = basename(spec).replace(/\.(tsx?|jsx?)$/, '')
  return skinBases.has(b) ? b : null
}

// Styling against theme generics lets components follow the current level.
// Explicit palette steps require an opt-out in the manifest.
const SCALE_REF = /(?:^|[\s"'`])(color-(?:1[0-2]|[1-9]))(?=$|[\s/"'`])/gm

function assertGenericsOnly(skin: Skin): void {
  if (skin.manifest.genericsOnly === false) return
  const hits = [
    ...new Set([...skin.source.matchAll(SCALE_REF)].map((match) => match[1])),
  ].sort()
  if (hits.length) {
    throw new Error(
      `skin "${skin.base}" violates the generics-only rule: references the color scale directly (${hits.join(', ')}). ` +
        `style against theme generics (background/border-color/…) so it restyles under any re-bound level, ` +
        `or set \`genericsOnly: false\` in the skin manifest if this skin intentionally uses palette steps.`
    )
  }
}

export function buildItem(
  skin: Skin,
  skinBases: Set<string>,
  stateTables?: StateTables
): RegistryItem {
  assertGenericsOnly(skin)
  const { dependencies, relatives } = classifyDependencies(skin.source)
  const type = skin.manifest.type ?? 'registry:ui'
  const target = `${installTargetDir}/${skin.base}.tsx`

  // After copying, every relative import must resolve to an installed sibling.
  const registryDeps = new Set<string>()
  for (const rel of relatives) {
    const sib = siblingSkinBase(rel, skinBases)
    if (!sib) {
      throw new Error(`skin "${skin.base}" imports non-skin relative "${rel}"`)
    }
    registryDeps.add(sib.toLowerCase())
  }

  const files: RegistryFile[] = [
    {
      path: target,
      content: renderConsumerCopy(skin, ''),
      type: type as RegistryFile['type'],
      target,
    },
  ]

  // non-derivable skin metadata rides along in `meta` (schema allows arbitrary
  // keys) so registry consumers and docs can surface native/token/theme needs.
  const meta: Record<string, unknown> = {}
  if (skin.manifest.native) meta.native = skin.manifest.native
  if (skin.manifest.peerDependencies)
    meta.peerDependencies = skin.manifest.peerDependencies
  if (skin.manifest.tokens) meta.tokens = skin.manifest.tokens
  if (skin.manifest.themes) meta.themes = skin.manifest.themes
  if (stateTables) {
    const derived = new Set(deriveStates(skin.source, stateTables))
    for (const s of skin.manifest.extraStates ?? []) derived.add(s)
    if (derived.size) meta.states = [...derived].sort()
  }

  const item: RegistryItem = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: skin.name,
    type,
    title: skin.manifest.title ?? skin.base,
    description: skin.manifest.description,
    files,
  }
  if (dependencies.length) item.dependencies = dependencies
  if (registryDeps.size) item.registryDependencies = [...registryDeps].sort()
  if (skin.manifest.categories?.length) item.categories = skin.manifest.categories
  if (Object.keys(meta).length) item.meta = meta

  return item
}
