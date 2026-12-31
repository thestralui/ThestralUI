import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { checkZeroGraph, formatZeroGraphFailure } from '@thestralui/compiler'
import { describe, expect, onTestFinished, test } from 'vitest'

/**
 * The gate matches on the package that owns a module, so a project that names
 * itself `@thestralui/something` used to see every one of its own modules reported
 * as a forbidden ThestralUI module. Ownership is the distinction that holds:
 * ThestralUI arrives as a resolved dependency, under a different package.json than
 * the one being built.
 */
function project(name: string) {
  const { root, dispose } = createTestWorkspace('zero-graph-')
  onTestFinished(dispose)
  writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name }))
  const entry = path.join(root, 'src', 'main.js')
  mkdirSync(path.dirname(entry), { recursive: true })
  writeFileSync(entry, '')

  const dependency = path.join(root, 'node_modules', '@thestralui', 'fixture-runtime')
  mkdirSync(path.join(dependency, 'dist'), { recursive: true })
  writeFileSync(
    path.join(dependency, 'package.json'),
    JSON.stringify({ name: '@thestralui/fixture-runtime' })
  )
  const runtime = path.join(dependency, 'dist', 'createComponent.mjs')
  writeFileSync(runtime, '')

  return { root, entry, runtime }
}

describe('the zero graph gate', () => {
  test("does not report a project's own modules for being named like ThestralUI", () => {
    const app = project('@thestralui/app')

    const checked = checkZeroGraph({
      root: app.root,
      entries: [app.entry],
      modules: [{ id: app.entry, importers: [] }],
    })

    expect(checked.thestraluiModules).toEqual([])
    expect(checked.forbidden).toEqual([])
  })

  test('rechecks the same installed path when a different build replaces its owner', () => {
    const app = project('app')
    const manifest = path.resolve(app.runtime, '../../package.json')
    const graph = { root: app.root, entries: [app.entry], modules: [{ id: app.runtime }] }
    writeFileSync(manifest, '{"name":"foreign"}')
    expect(checkZeroGraph(graph).forbidden).toEqual([])
    writeFileSync(manifest, '{"name":"@thestralui/fixture-runtime"}')
    expect(checkZeroGraph(graph).forbidden.map(({ id }) => id)).toEqual([app.runtime])
  })

  test('still reports a resolved ThestralUI dependency in that same project', () => {
    const app = project('@thestralui/app')

    const checked = checkZeroGraph({
      root: app.root,
      entries: [app.entry],
      modules: [
        { id: app.entry, importers: [] },
        { id: app.runtime, importers: [app.entry] },
      ],
    })

    expect(checked.thestraluiModules).toEqual([app.runtime])
    expect(checked.forbidden.map((entry) => entry.id)).toEqual([app.runtime])
    expect(checked.forbidden[0]?.owner).toBe('@thestralui/fixture-runtime')
  })

  test("holds when the entry is not the project's own module", () => {
    const app = project('@thestralui/app')
    // webpack's entry for a Next app is node_modules/next/dist/client/next.js,
    // so deriving the project from its entries reads `next` as the project and
    // the exclusion never applies
    const frameworkEntry = path.join(
      app.root,
      'node_modules',
      'next',
      'dist',
      'client',
      'next.js'
    )
    mkdirSync(path.dirname(frameworkEntry), { recursive: true })
    writeFileSync(
      path.join(app.root, 'node_modules', 'next', 'package.json'),
      '{"name":"next"}'
    )
    writeFileSync(frameworkEntry, '')

    const checked = checkZeroGraph({
      root: app.root,
      entries: [frameworkEntry],
      modules: [
        { id: frameworkEntry, importers: [] },
        { id: app.entry, importers: [frameworkEntry] },
      ],
    })

    expect(checked.thestraluiModules).toEqual([])
    expect(checked.forbidden).toEqual([])
  })

  test('names the owning package in the failure, which the path does not show', () => {
    const app = project('my-app')
    const checked = checkZeroGraph({
      root: app.root,
      entries: [app.entry],
      modules: [
        { id: app.entry, importers: [] },
        { id: app.runtime, importers: [app.entry] },
      ],
    })

    const message = formatZeroGraphFailure({
      integration: 'vite',
      graph: 'zero',
      entries: [app.entry],
      moduleCount: 2,
      thestraluiModules: checked.thestraluiModules,
      forbidden: checked.forbidden,
      cssArtifact: null,
      identity: 'test',
    })

    expect(message).toContain('(package @thestralui/fixture-runtime)')
  })
})
