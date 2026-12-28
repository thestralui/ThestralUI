import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'

test('the test app defaults to CSS on web with the same native motion presets', () => {
  // The compiler entry evaluates the real preset tables without a native runtime.
  const config = execFileSync(
    process.execPath,
    [
      '--conditions=thestralui-compiler',
      '-e',
      `import config, { animationsReanimated } from '../src/thestralui.config'
       console.log(JSON.stringify([config.animations.outputStyle, config.animations.animations, animationsReanimated.animations]))`,
    ],
    { cwd: import.meta.dir, encoding: 'utf8' }
  )
  const [driver, webPresets, nativePresets] = JSON.parse(config)
  expect(driver).toBe('css')
  expect(webPresets).toEqual(nativePresets)
})
