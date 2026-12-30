import { registerRequire } from '@thestralui/compiler'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { compileFunction } from 'node:vm'
import { expect, test } from 'vitest'
import {
  canFlatten,
  type StaticConfig,
} from '../../../../devtools/compiler/src/static/decisions/candidate'

const from = createRequire(import.meta.url)
const routes = Object.keys(from('thestralui/package.json').exports)
  .filter((key) => !/\.(css|json)$/.test(key))
  .map((key) => 'thestralui' + key.slice(1))

// Evaluate the real export graph for each set of conditions. In particular,
// the same name can refer to different components on the root and unstyled.
type Entry = Record<string, { staticConfig?: StaticConfig } | undefined>
async function entries(conditions: string[]): Promise<Record<string, Entry>> {
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: routes
        .map((route, i) => `export * as e${i} from ${JSON.stringify(route)}`)
        .join('\n'),
    },
    conditions,
    logLevel: 'error',
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    define: {
      'process.env.THESTRALUI_TARGET': '"native"',
      'process.env.NODE_ENV': '"production"',
      'process.env.EXPO_OS': '"android"',
      __DEV__: 'false',
    },
    plugins: [
      {
        name: 'native-peers',
        setup(builder) {
          builder.onResolve({ filter: /^(?:[a-z]|@)/ }, ({ path }) =>
            /^@?thestralui(?:\/|$)/.test(path) &&
            path !== '@thestralui/nitro-style-engine'
              ? undefined
              : { path, external: true }
          )
        },
      },
    ],
  })
  const output = { exports: {} }
  const { unregister } = registerRequire('native', { nativePlatform: 'android' })
  try {
    compileFunction(result.outputFiles[0].text, ['module', 'exports', 'require'])(
      output,
      output.exports,
      from
    )
    return output.exports
  } finally {
    unregister()
  }
}

test('every flattenable native export preserves the device host contract', async () => {
  const runtime = await entries(['react-native'])
  const descriptors = await entries(['thestralui-compiler', 'react-native'])
  const root = 'e' + routes.indexOf('thestralui')
  const unsafe: string[] = []
  const eligible: string[] = []
  for (const [i, route] of routes.entries()) {
    for (const [name, component] of Object.entries(descriptors['e' + i])) {
      const config = component?.staticConfig
      if (!config || !canFlatten(config, 'native')) continue
      const actual = runtime['e' + i][name]?.staticConfig
      const key = route + '#' + name
      eligible.push(key)
      // A text-forwarding skin has a compiled equivalent in _withStableStyle
      // that reads native body defaults and handles plain labels.
      if (
        actual?.isText &&
        Object.hasOwn(actual, Symbol.for('thestralui.forwardsText'))
      ) {
        expect(actual).toBe(runtime[root].Text?.staticConfig)
        expect(component).toBe(descriptors[root].Text)
        expect(config.defaultProps?.color).toBe('color')
        continue
      }
      if (!actual || !canFlatten(actual, 'native')) unsafe.push(key)
    }
  }
  expect(eligible).toContain('thestralui#View')
  expect(eligible).toContain('thestralui#Text')
  expect(unsafe).toEqual([])
})
