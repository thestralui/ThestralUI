// @vitest-environment node
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { afterAll, describe, expect, test } from 'vitest'
import type { LoaderContext, Module } from 'webpack'
import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'

const load = createRequire(import.meta.url)
const project = createTestWorkspace('webpack-ownership-')
afterAll(project.dispose)

describe('webpack compilation ownership', () => {
  test('importing the loader leaves the host environment and stack limit untouched', () => {
    const snapshot = () => ({
      target: process.env.THESTRALUI_TARGET,
      server: process.env.THESTRALUI_IS_SERVER,
      static: process.env.IS_STATIC,
      stack: Error.stackTraceLimit,
      controller: Object.hasOwn(globalThis, '__thestralui_webpack_zero_controllers__'),
    })
    const original = snapshot()
    load('thestralui-loader')
    expect(snapshot()).toEqual(original)
  })

  test('overlapping compilations can reuse an island id and replay only their own cached CSS', () => {
    const {
      webpackBuild,
      bindWebpackIsland,
      publishZeroBuildInfo,
      collectZeroBuildInfo,
    } = load(
      join(load.resolve('thestralui-loader/package.json'), '../dist/cjs/zeroRuntime.cjs')
    ) as typeof import('../../../../devtools/bundlers/webpack/src/zeroRuntime')
    const root = project.root
    const resource = join(root, 'Panel.tsx')
    writeFileSync(resource, 'export default function Panel() { return null }')
    const build = (outputCSS: string) => {
      const options = {
        outputCSS,
        experimental: { zeroRuntime: { islands: ['Panel.tsx'] } },
      }
      const params = {}
      const parent = webpackBuild(params, options, root)
      const childParams = {}
      const [island] = parent.zero!.resolved.islands
      bindWebpackIsland(childParams, parent, island!.id)
      const child = webpackBuild(childParams, options, root)
      expect(webpackBuild(params, options, root)).toBe(parent)
      expect(parent.island).toBeUndefined()
      expect(child.island).toBe('Panel')
      expect(child.zero).toBe(parent.zero)
      return { parent, child }
    }
    const first = build('first.css')
    const second = build('second.css')
    expect(first.parent.frontend).not.toBe(second.parent.frontend)
    expect(first.parent.load).not.toBe(second.parent.load)
    expect(first.parent.zero!.artifact.cssPath).toBe(join(root, 'first.css'))
    expect(second.parent.zero!.artifact.cssPath).toBe(join(root, 'second.css'))

    function publish({ child }: ReturnType<typeof build>, css: string) {
      const module = { resource, buildInfo: {} }
      publishZeroBuildInfo(
        child.zero!,
        { resourcePath: resource, _module: module } as unknown as LoaderContext<unknown>,
        {
          island: child.island!,
          css,
          bridgeCSS: [],
          bridges: [],
          violations: [],
          erasedExports: [],
        }
      )
      return module as unknown as Module
    }

    const a = publish(first, '.first{}')
    const b = publish(second, '.second{}')
    expect(collectZeroBuildInfo(second.parent.zero!, [b]).restored).toBe(0)
    expect(collectZeroBuildInfo(first.parent.zero!, [a]).restored).toBe(0)
    expect(first.parent.zero!.artifact.islandCSS('Panel')).toEqual(['.first{}'])
    expect(second.parent.zero!.artifact.islandCSS('Panel')).toEqual(['.second{}'])

    const warm = build('first.css')
    expect(warm.parent.zero!.artifact.islandCSS('Panel')).toEqual([])
    expect(collectZeroBuildInfo(warm.parent.zero!, [a]).restored).toBe(1)
    expect(warm.parent.zero!.artifact.islandCSS('Panel')).toEqual(['.first{}'])
  })
})
