import { join } from 'node:path'

import { pathExists } from 'fs-extra'

let cachedPath = ''

export async function getDefaultThestralUIConfigPath({
  cwd = '.',
  cache = true,
}: {
  cwd?: string
  // TODO this isn't passed down / could avoid
  cache?: boolean
}): Promise<string> {
  if (cache && cachedPath) {
    return cachedPath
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

  cachedPath = found
  return found
}
