import { createTestWorkspace } from '../../../../repo/ci/lib/test-workspace'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { loadThestralUI } from '@thestralui/compiler'

// regression: a cjs config runs createThestralUI on the CJS build of core, while
// esm component bundles import the ESM build, a separate instance that never
// got the config: empty module-local state, global config fallback warning.

const probe = globalThis as { __esmComponentsCore?: typeof import('thestralui/styling') }

let workspace: ReturnType<typeof createTestWorkspace>
let componentsPath: string

beforeEach(() => {
  workspace = createTestWorkspace('cjs-config-esm-components-', {
    nodeModules: join(import.meta.dirname, '../../../../node_modules'),
  })

  // component bundle format comes from the package "type", like thestralui itself
  const componentsDir = join(workspace.root, 'esm-components')
  mkdirSync(componentsDir)
  writeFileSync(
    join(componentsDir, 'package.json'),
    JSON.stringify({ name: 'esm-components', type: 'module', main: 'index.js' })
  )
  componentsPath = join(componentsDir, 'index.js')
  writeFileSync(
    componentsPath,
    `import * as core from 'thestralui/styling'
globalThis.__esmComponentsCore = core
export const PlainValue = {}
`
  )
})

afterEach(() => {
  workspace.dispose()
  delete probe.__esmComponentsCore
})

describe('cjs config with esm components', () => {
  test('installs the config into the core instance esm components use', async () => {
    const project = await loadThestralUI(
      {
        root: workspace.root,
        config: resolve(import.meta.dirname, 'lib/thestralui.config.cjs'),
        components: [componentsPath],
        platform: 'web',
      },
      true
    )
    const config = project?.thestraluiConfig
    const core = probe.__esmComponentsCore
    expect(config).toBeDefined()
    expect(core).toBeDefined()

    const mediaKeys = Object.keys(config?.media ?? {})
    expect(mediaKeys.length).toBeGreaterThan(0)
    // module-local, so only set by installing the config, never by the fallback
    expect(Object.keys(core?.mediaQueryConfig ?? {})).toEqual(mediaKeys)
    expect(core?.getConfig()).toBe(config)
  })
})
