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
  return platform === 'native' ? 'thestralui/native' : 'thestralui/styling'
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
): typeof import('thestralui/styling') {
  const specifier = getThestralUICoreSpecifier(platform)
  const restore = enterThestralUICoreEnv()
  try {
    return ogRequire(specifier)
  } finally {
    restore()
  }
}

/**
 * ESM build of thestralui/styling, resolved as an ESM bundle in `dir` resolves it.
 * A separate instance from `requireThestralUICore`'s CJS build.
 */
export async function importThestralUICoreFrom(
  dir: string,
  platform: ThestralUIPlatform
): Promise<typeof import('thestralui/styling')> {
  const specifier = getThestralUICoreSpecifier(platform)
  const entry = join(dir, `thestralui-core.${platform}.mjs`)
  const descriptors =
    platform === 'native'
      ? `export { View, Text, validStyles, stylePropsView, stylePropsText, stylePropsAll } from '${specifier}'\n`
      : ''
  writeFileSync(entry, `export * from 'thestralui/styling'\n${descriptors}`)
  const restore = enterThestralUICoreEnv()
  try {
    return await import(pathToFileURL(entry).href)
  } finally {
    restore()
  }
}
