import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { expect, test } from 'vitest'
import { createMetroCompilerResolver } from '../../../devtools/bundlers/metro/src/metroResolver'

const glassRoot = dirname(
  createRequire(join(process.cwd(), 'package.json')).resolve(
    '@thestralui/glass-runtime/package.json'
  )
)
const testApp = join(glassRoot, '../../../apps/harness/package.json')
const projectRoot = dirname(testApp)
const { getDefaultConfig } = createRequire(testApp)('expo/metro-config')
const config = getDefaultConfig(projectRoot)
const metro = createMetroCompilerResolver({ projectRoot, resolver: config.resolver })
const dist = join(glassRoot, 'dist/esm')

function resolveRelative(importer: string, prefix: string, platform: string) {
  const bytes = readFileSync(importer, 'utf8')
  const specifier = [...bytes.matchAll(/["'](\.\/[^"']+)["']/g)]
    .map((match) => match[1])
    .find((path) => path.startsWith(prefix))
  if (!specifier) throw new Error(`Missing ${prefix} in ${basename(importer)}`)
  const result = metro.resolve(importer, { specifier, isESMImport: true }, platform)
  if (!result) throw new Error(`Metro could not resolve ${specifier}`)
  return result.resolvedId
}

test.each(['ios', 'android', 'web'])(
  'Expo Metro resolves the shipped presentation provider and platform-specific actions on %s',
  (platform) => {
    const extension = platform === 'web' ? '.mjs' : '.native.js'
    const provider = resolveRelative(
      join(dist, 'actions' + extension),
      './presentations',
      platform
    )
    if (platform !== 'web') {
      expect(readFileSync(provider, 'utf8')).not.toMatch(
        /PresentationSurface|PresentationPortal|sameStyle/
      )
    }
    const surface = resolveRelative(
      platform === 'web' ? provider : join(dist, 'sameStylePresentations.native.js'),
      './PresentationSurface',
      platform
    )
    const host = resolveRelative(provider, './presentationHost', platform)
    expect(basename(host)).toBe('presentationHost' + extension)
    expect(resolveRelative(surface, './presentationHost', platform)).toBe(host)
    if (platform === 'android') {
      expect(basename(resolveRelative(host, './shareImages', platform))).toBe(
        'shareImages.android.js'
      )
    }
  }
)
