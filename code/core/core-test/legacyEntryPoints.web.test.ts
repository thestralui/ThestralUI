import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, resolve } from 'node:path'
import { compileFunction } from 'node:vm'
import { expect, test } from 'vitest'

// Legacy compiler and TypeScript consumers resolve physical files instead
// of package exports. Test the same paths even when exports are enabled here.
const require = createRequire(import.meta.url)
const fallbacks = [
  require.resolve('../config/animations-css.cjs'),
  require.resolve('../config/animations-css.d.ts'),
  require.resolve('../config/animations-motion.cjs'),
  require.resolve('../config/animations-motion.d.ts'),
  require.resolve('../config/animations-reanimated.cjs'),
  require.resolve('../config/animations-reanimated.d.ts'),
  require.resolve('../config/animations-rn.cjs'),
  require.resolve('../config/animations-rn.d.ts'),
  require.resolve('../config/v6.cjs'),
  require.resolve('../config/v6.d.ts'),
  require.resolve('../config/v6-base.cjs'),
  require.resolve('../config/v6-base.d.ts'),
  require.resolve('../config/v6-builder.cjs'),
  require.resolve('../config/v6-builder.d.ts'),
  require.resolve('../core/inject-styles.cjs'),
  require.resolve('../core/native.cjs'),
  require.resolve('../core/native.d.ts'),
  require.resolve('../core/native-test.cjs'),
  require.resolve('../core/native-test.d.ts'),
  require.resolve('../core/reactNativeTypes.cjs'),
  require.resolve('../native/gesture-handler.cjs'),
  require.resolve('../native/setup-burnt.cjs'),
  require.resolve('../native/setup-expo-ui-menu.cjs'),
  require.resolve('../native/setup-gesture-handler.cjs'),
  require.resolve('../native/setup-keyboard-controller.cjs'),
  require.resolve('../native/setup-safe-area.cjs'),
  require.resolve('../native/setup-one-portal.cjs'),
  require.resolve('../native/setup-teleport.cjs'),
  require.resolve('../native/setup-worklets.cjs'),
  require.resolve('../native/setup-zeego.cjs'),
  require.resolve('../shorthands/v4.cjs'),
  require.resolve('../shorthands/v4.d.ts'),
  require.resolve('../shorthands/v5.cjs'),
  require.resolve('../shorthands/v5.d.ts'),
  require.resolve('../shorthands/v6.cjs'),
  require.resolve('../shorthands/v6.d.ts'),
  require.resolve('../../ui/thestralui/native.cjs'),
  require.resolve('../../ui/thestralui/native.d.ts'),
  require.resolve('../../ui/thestralui/native-test.cjs'),
  require.resolve('../../ui/thestralui/native-test.d.ts'),
  require.resolve('../../ui/thestralui/react-native-web.cjs'),
  require.resolve('../../ui/thestralui/web.cjs'),
]

const entries = fallbacks.map((path) => ({
  name: basename(dirname(path)) + '/' + basename(path),
  path,
}))
test.each(entries)('legacy entry $name forwards to the published subpath', ({ path }) => {
  const root = dirname(path)
  const file = basename(path)
  const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
  const subpath = './' + file.replace(/\.(cjs|d\.ts)$/, '')
  expect(manifest.files).toContain(file)
  const entry = manifest.exports[subpath]
  const source = readFileSync(path, 'utf8')
  if (file.endsWith('.d.ts')) {
    // A full re-export must resolve to the same declaration, including
    // directory index declarations used by the native bundles.
    const target = source.trim().match(/^export \* from ['"]([^'"]+)['"];?$/)?.[1]
    expect(target).toBeTruthy()
    const stem = resolve(root, target!)
    const declaration = existsSync(stem + '.d.ts')
      ? stem + '.d.ts'
      : resolve(stem, 'index.d.ts')
    expect(existsSync(declaration)).toBe(true)
    expect(declaration).toBe(resolve(root, entry.types))
    return
  }

  // Run the actual forwarder without initializing optional native modules
  // or configuring multiple animation drivers in the same process.
  const local = createRequire(path)
  const loaded: string[] = []
  const exports = { named: Symbol(), default: Symbol() }
  const shim = { exports: {} }
  const run = compileFunction(source, ['module', 'require'], { filename: path })
  run(shim, (specifier: string) => {
    loaded.push(local.resolve(specifier))
    return exports
  })
  expect(loaded).toEqual([resolve(root, entry.require)])
  expect(shim.exports).toStrictEqual(exports)
})
