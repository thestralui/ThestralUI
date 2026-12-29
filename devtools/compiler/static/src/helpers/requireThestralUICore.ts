// this allows us to swap between core native and web in the same process:

import type { ThestralUIPlatform } from '../types'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const nodeRequire = createRequire(
  typeof __filename === 'string' ? __filename : import.meta.url
)

function getThestralUICoreSpecifier(platform: ThestralUIPlatform) {
  if (!platform) {
    throw new Error(`No platform given to requireThestralUICore`)
  }
  return platform === 'native' ? '@thestralui/core/native' : '@thestralui/core'
}

// avoid tree shaking out themes; returns restore
function enterThestralUICoreEnv() {
  const og1 = process.env.THESTRALUI_IS_SERVER
  const og2 = process.env.THESTRALUI_KEEP_THEMES
  process.env.THESTRALUI_IS_SERVER ||= '1'
  process.env.THESTRALUI_KEEP_THEMES ||= '1'
  return () => {
    process.env.THESTRALUI_IS_SERVER = og1
    process.env.THESTRALUI_KEEP_THEMES = og2
  }
}

export function requireThestralUICore(
  platform: ThestralUIPlatform,
  ogRequire: Function = nodeRequire
): typeof import('@thestralui/core') {
  const specifier = getThestralUICoreSpecifier(platform)
  const restore = enterThestralUICoreEnv()
  const exported = ogRequire(specifier)
  restore()
  return exported
}

/**
 * ESM build of @thestralui/core, resolved as an ESM bundle in `dir` resolves it.
 * A separate instance from `requireThestralUICore`'s CJS build.
 */
export async function importThestralUICoreFrom(
  dir: string,
  platform: ThestralUIPlatform
): Promise<typeof import('@thestralui/core')> {
  const specifier = getThestralUICoreSpecifier(platform)
  const entry = join(dir, `thestralui-core.${platform}.mjs`)
  writeFileSync(entry, `export * from '${specifier}'\n`)
  const restore = enterThestralUICoreEnv()
  try {
    return await import(pathToFileURL(entry).href)
  } finally {
    restore()
  }
}
