import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, extname, join, resolve } from 'node:path'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

export function resolveWebOrNativeSpecificEntry(entry: string, platform?: string) {
  const workspaceRoot = resolve()
  const resolved = nodeRequire.resolve(entry, { paths: [workspaceRoot] })
  const ext = extname(resolved)
  const fileName = basename(resolved).replace(ext, '')
  const target = platform || process.env.THESTRALUI_TARGET || 'web'
  const specificExt = target === 'web' ? 'web' : 'native'
  const specificFile = join(dirname(resolved), fileName + '.' + specificExt + ext)
  if (existsSync(specificFile)) {
    return specificFile
  }
  return entry
}
