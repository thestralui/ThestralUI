import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { skinSourceRoot } from './config'
import type { SkinManifest } from './types'

export type SkinEntry = {
  base: string
  name: string
  file: string
  manifest: SkinManifest
}

export async function discoverSkins(root = skinSourceRoot) {
  const entries = new Map<string, SkinEntry>()
  const sources = new Set<string>()
  for (const path of readdirSync(root, { recursive: true, encoding: 'utf8' }).sort()) {
    if (!path.endsWith('.manifest.ts')) continue
    const module = await import(join(root, path))
    const manifest: SkinManifest = module.manifest ?? module.default
    if (
      !manifest ||
      typeof manifest.id !== 'string' ||
      !/^[a-z][a-z0-9]*$/i.test(manifest.id) ||
      typeof manifest.source !== 'string' ||
      typeof manifest.description !== 'string' ||
      !manifest.description.trim()
    ) {
      throw Error(`Invalid skin manifest: ${path}`)
    }

    const base = manifest.id
    const name = base.toLowerCase()
    const file = resolve(root, dirname(path), manifest.source)
    if (entries.has(name)) throw Error(`Duplicate registry item: ${name}`)
    if (sources.has(file)) throw Error(`Duplicate registry source: ${file}`)
    if (file.endsWith('.tsx')) {
      if (file !== join(root, path.replace(/\.manifest\.ts$/, '.skin.tsx'))) {
        throw Error(`Expected a co-located skin for ${path}`)
      }
    } else if (
      !file.endsWith('.ts') ||
      (manifest.type !== 'registry:hook' && manifest.type !== 'registry:lib')
    ) {
      throw Error(
        `Only registry libraries and hooks can use a plain TypeScript module: ${base}`
      )
    }
    sources.add(file)
    entries.set(name, { base, name, file, manifest })
  }
  return [...entries.values()].sort((a, b) =>
    a.base < b.base ? -1 : a.base > b.base ? 1 : 0
  )
}
