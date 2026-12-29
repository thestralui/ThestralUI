import type { SkinManifest } from '../../packages/ui/src/components/registry-manifest'

export type { SkinManifest }
type RegistryItemType = NonNullable<SkinManifest['type']>
type RegistryFileType = Exclude<RegistryItemType, 'registry:font'>

export type RegistryFile = {
  path: string
  content: string
  type: RegistryFileType
  target?: string
}

// a shadcn registry-item.json (the copy-paste payload a user installs)
export type RegistryItem = {
  $schema?: string
  name: string
  type: RegistryItemType
  title?: string
  description?: string
  author?: string
  dependencies?: string[]
  devDependencies?: string[]
  registryDependencies?: string[]
  files?: RegistryFile[]
  categories?: string[]
  meta?: Record<string, unknown>
  docs?: string
}

// the top-level registry.json index
export type Registry = {
  $schema?: string
  name: string
  homepage: string
  items: RegistryItem[]
}
