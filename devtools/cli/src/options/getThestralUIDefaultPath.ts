import { join } from 'node:path'

import { pathExists } from 'fs-extra'

let cached: { cwd: string; path: string } | undefined

export async function getDefaultThestralUIConfigPath({
  cwd = '.',
  cache = true,
}: {
  cwd?: string
  cache?: boolean
} = {}): Promise<string> {
  if (cache && cached?.cwd === cwd) {
    return cached.path
  }

  const defaultPaths = ['thestralui.config.ts', join('src', 'thestralui.config.ts')].map(
    (p) => join(cwd, p)
  )
  const existing = (
    await Promise.all(defaultPaths.map((path) => pathExists(path)))
  ).findIndex((x) => !!x)
  const found = defaultPaths[existing]
  if (!found) {
    throw new Error(`No found thestralui.config.ts`)
  }

  if (cache) cached = { cwd, path: found }
  return found
}
