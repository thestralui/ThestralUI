import { resolve } from 'node:path'
import {
  generateIslandEntrySource,
  generateIslandLoaderSource,
} from '@thestralui/compiler'
import { ZERO_ANIMATED_NUMBER_MODULE } from '@thestralui/compiler/core'
import { expect, test } from 'vitest'
import { extractForNative } from './lib/extract'

// Match literal specifiers independent of the host's ESM/CommonJS transform.
// An unexpected legacy import must fail even if another helper uses the right path.
function routes(code: string) {
  return new Set(
    Array.from(
      code.matchAll(/['"`](@?thestralui(?:\/[^'"`]+)?)['"`]/g),
      ([, route]) => route
    )
  )
}

test.each([true, false])(
  'native output uses only public helper routes (fast path %s)',
  async (nativeFastPath) => {
    const themed = await extractForNative(
      `
    import { YStack } from 'thestralui'
    export function Test() {
      return <YStack testID="themed" bg="background" padding={8} />
    }
  `,
      { options: { experimental: { nativeFastPath } } }
    )
    expect(themed.code).toContain(
      nativeFastPath ? '_withNativeStyle' : '_withStableStyle'
    )
    expect(routes(themed.code)).toEqual(new Set(['thestralui', 'thestralui/compiled']))
    const dom = await extractForNative(`
    import { html } from 'thestralui/styling'
    export const Test = () => <html.div />
  `)
    expect(routes(dom.code)).toEqual(new Set(['thestralui/styling', 'thestralui/dom']))
  }
)

test('island and zero-runtime output contain only the intended runtime imports', () => {
  const input = {
    integration: 'test',
    island: {
      id: 'fixture',
      entry: resolve('entry.js'),
      loader: resolve('loader.js'),
      module: resolve('fixture.js'),
    },
    configPath: resolve('config.js'),
    scriptUrl: '/fixture.js',
    cssHref: '/fixture.css',
  }
  expect(routes(generateIslandEntrySource(input))).toEqual(
    new Set(['thestralui/provider', 'thestralui/styling', 'thestralui/compiled'])
  )
  expect(routes(generateIslandLoaderSource(input))).toEqual(new Set())
  expect(ZERO_ANIMATED_NUMBER_MODULE).toBe('@thestralui/web/animated-number')
})
