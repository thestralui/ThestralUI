import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { sep } from 'node:path'

const require = createRequire(import.meta.url)
for (const peer of [
  'react-native',
  'react-native-reanimated',
  'react-native-worklets',
  'react-native-nitro-modules',
]) {
  assert.throws(() => require.resolve(peer), { code: 'MODULE_NOT_FOUND' })
}

for (const specifier of [
  'thestralui',
  'thestralui/compiled',
  'thestralui/presets/v6',
  'thestralui/animations/reanimated',
]) {
  const file = fileURLToPath(import.meta.resolve(specifier))
  assert(file.startsWith(process.cwd() + sep + 'node_modules' + sep), file)
}

const { createThestralUI } = await import('thestralui')
const { defaultConfig } = await import('thestralui/presets/v6')
const { animationsReanimated } = await import('thestralui/animations/reanimated')
const compiled = await import('thestralui/compiled')
const config = createThestralUI({ ...defaultConfig, animations: animationsReanimated })
assert.equal(config.animations.outputStyle, 'inline')
assert.ok(Object.keys(config.themes).length > 0)
assert.equal(typeof compiled._withNativeStyle, 'function')
assert.equal(typeof compiled._withStableStyle, 'function')
assert.equal(typeof compiled.createCompiledThemeUpdateState, 'function')
console.log('packed native config evaluated')
