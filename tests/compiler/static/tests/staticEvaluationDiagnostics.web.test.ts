import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, test } from 'vitest'

import { ThestralUIPlugin } from '../../../../devtools/bundlers/webpack/src/ThestralUIPlugin'
import { esbundleThestralUIConfig } from '../../../../devtools/compiler/static/src/node/bundle'
import {
  bundleConfig,
  loadComponentsInner,
  loadComponentsInnerSync,
  type LoadedComponents,
  type ThestralUIProjectInfo,
} from '../../../../devtools/compiler/static/src/node/bundleConfig'
import { getThestralUIConfigPathFromOptionsConfig } from '../../../../devtools/compiler/static/src/node/getThestralUIConfigPathFromOptionsConfig'
import { registerRequire } from '../../../../devtools/compiler/static/src/node/registerRequire'
import { thestraluiStaticEvaluationModules } from '../../../../devtools/compiler/static/src/staticEvaluationIgnoredModules'

type DiscoveredConfig = Pick<ThestralUIProjectInfo, 'dependencies'> & {
  components: LoadedComponents[]
}

const root = mkdtempSync(join(tmpdir(), 'thestralui-static-evaluation-'))
const driverRoot = join(root, 'driver')
mkdirSync(driverRoot)
symlinkSync(
  join(process.cwd(), '../../../node_modules'),
  join(driverRoot, 'node_modules')
)
const componentPath = join(root, 'components.cjs')
const esmComponentPath = join(root, 'components.mjs')
const topLevelAwaitPath = join(root, 'top-level-await.mjs')
const configuredComponentPath = join(root, 'configured-component.ts')
const dependencyPath = join(root, 'node_modules', 'audit-vector-icons')
mkdirSync(dependencyPath, { recursive: true })
writeFileSync(
  join(dependencyPath, 'package.json'),
  JSON.stringify({ name: 'audit-vector-icons', main: 'index.js' })
)
writeFileSync(
  join(dependencyPath, 'index.js'),
  `throw new Error("Cannot find native module 'AuditNative'")\n`
)
writeFileSync(configuredComponentPath, `export * from 'audit-vector-icons'\n`)
writeFileSync(
  componentPath,
  `require('audit-runtime-only-module')\nmodule.exports = { PlainValue: {} }\n`
)
writeFileSync(topLevelAwaitPath, `await Promise.resolve()\nexport default {}\n`)
writeFileSync(
  esmComponentPath,
  `import 'audit-runtime-only-esm'\nexport const PlainValue = {}\n`
)

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('static evaluation diagnostics', () => {
  test('loads native glass components in Node without initializing the device bridge', async () => {
    const entry = join(driverRoot, 'glass-controls.ts')
    writeFileSync(
      entry,
      "export { Glass } from '@thestralui/glass'\nexport { GlassButton } from '@thestralui/glass/action'\n"
    )
    const result: DiscoveredConfig | undefined = await bundleConfig(
      {
        root: process.cwd(),
        config: 'tests/lib/thestralui.config.cjs',
        components: [entry],
        platform: 'native',
        nativePlatform: 'ios',
      },
      true
    )
    expect(result?.components.some(({ nameToInfo }) => 'GlassButton' in nameToInfo)).toBe(
      true
    )
    expect(result?.dependencies).not.toEqual(
      expect.arrayContaining([expect.stringContaining('/expo-modules-core/')])
    )
  })

  test('discovers Sheet without loading the device-only Material window during extraction', async () => {
    const entry = join(driverRoot, 'material-controls.ts')
    writeFileSync(entry, "export { SheetContainer } from '@thestralui/sheet'\n")
    const result: DiscoveredConfig | undefined = await bundleConfig(
      {
        root: process.cwd(),
        config: 'tests/lib/thestralui.config.cjs',
        components: [entry],
        platform: 'native',
        nativePlatform: 'android',
      },
      true
    )
    expect(
      result?.components.some(({ nameToInfo }) => 'SheetContainer' in nameToInfo)
    ).toBe(true)
    expect(result?.dependencies).not.toEqual(
      expect.arrayContaining([expect.stringContaining('/react-native-screens/')])
    )
  })

  test.each(['native', 'web'] as const)(
    'bundles the reanimated compiler driver for %s config evaluation',
    async (platform) => {
      const entry = join(driverRoot, `reanimated-${platform}.ts`)
      writeFileSync(
        entry,
        `import { createAnimations } from '@thestralui/animations-reanimated'
export const driver = createAnimations({
  quick: { damping: 20, mass: 1.2, stiffness: 250 },
  timing: { type: 'timing', duration: 100 },
})`
      )
      for (const conditions of [undefined, ['react-native']]) {
        const outfile = join(driverRoot, `reanimated-${platform}-${!!conditions}.cjs`)
        await esbundleThestralUIConfig(
          {
            entryPoints: [entry],
            outfile,
            format: 'cjs',
            conditions,
          },
          platform
        )
        const { driver } = createRequire(import.meta.url)(outfile)
        expect(driver.animations).toEqual({
          quick: { type: 'spring', damping: 20, mass: 1.2, stiffness: 250 },
          timing: { type: 'timing', duration: 100 },
        })
        expect(() => driver.useAnimatedNumber(0)).toThrow('ran during config evaluation')
      }
    }
  )

  test('keeps the built-in ignore list exact and reviewable', () => {
    expect(Object.isFrozen(thestraluiStaticEvaluationModules)).toBe(true)
    expect(Object.keys(thestraluiStaticEvaluationModules)).toEqual([
      'react-native-safe-area-context',
      'react-native-worklets',
    ])
  })

  test('evaluates a bare reanimated component package on the sync path', () => {
    expect(
      loadComponentsInnerSync({
        platform: 'native',
        components: ['@thestralui/animations-reanimated'],
      })
    ).toEqual([
      {
        moduleName: '@thestralui/animations-reanimated',
        nameToInfo: {},
      },
    ])

    const animations = {
      '100ms': { type: 'timing' as const, duration: 100 },
      quick: { type: 'spring' as const, damping: 20, mass: 1.2, stiffness: 250 },
    }
    const { thestraluiRequire, unregister } = registerRequire('native')
    try {
      const evaluated = thestraluiRequire('@thestralui/animations-reanimated')
      expect(evaluated.createAnimations(animations).animations).toEqual(animations)
    } finally {
      unregister()
    }
  })

  test('reports the failed module, importer, reason, and remediation', () => {
    let message = ''
    try {
      loadComponentsInnerSync({
        platform: 'web',
        components: [componentPath],
      })
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }

    expect(message).toContain('audit-runtime-only-module')
    expect(message).toContain(componentPath)
    expect(message).toContain("Cannot find module 'audit-runtime-only-module'")
    expect(message).toContain(
      'add "audit-runtime-only-module" to dangerouslyIgnoreStaticEvaluationModules'
    )
  })

  test('connects a bundled dependency failure to the configured import', async () => {
    await expect(
      bundleConfig(
        {
          root: process.cwd(),
          config: 'tests/lib/thestralui.config.cjs',
          components: [configuredComponentPath],
          platform: 'web',
        },
        true
      )
    ).rejects.toThrowError(
      expect.objectContaining({
        message: expect.stringMatching(
          /Static evaluation could not proceed for configured component .*configured-component\.ts.*The import "audit-vector-icons" reached module "AuditNative".*dangerouslyIgnoreStaticEvaluationModules/s
        ),
      })
    )
  })

  test('only ignores evaluation failures named by the project', () => {
    expect(
      loadComponentsInnerSync({
        platform: 'web',
        components: [componentPath],
        dangerouslyIgnoreStaticEvaluationModules: ['audit-runtime-only-module'],
      })
    ).toEqual([{ moduleName: componentPath, nameToInfo: {} }])
  })

  test('applies the explicit ignore to ESM component evaluation', async () => {
    await expect(
      loadComponentsInner(
        {
          platform: 'web',
          components: [esmComponentPath],
          dangerouslyIgnoreStaticEvaluationModules: ['audit-runtime-only-esm'],
        },
        true
      )
    ).resolves.toEqual([{ moduleName: esmComponentPath, nameToInfo: {} }])
  })

  test('configured webpack component resolution fails unless explicitly ignored', () => {
    const unresolved = new ThestralUIPlugin({
      platform: 'web',
      components: ['audit-missing-component'],
    })
    expect(() => unresolved.componentsFullPaths).toThrowError(
      expect.objectContaining({
        message: expect.stringContaining(
          'Failed to resolve configured component "audit-missing-component"'
        ),
      })
    )

    const ignored = new ThestralUIPlugin({
      platform: 'web',
      components: ['audit-missing-component'],
      dangerouslyIgnoreStaticEvaluationModules: ['audit-missing-component'],
    })
    expect(ignored.componentsFullPaths).toEqual([])
  })

  test('reports top-level await when the requested output cannot represent it', async () => {
    await expect(
      esbundleThestralUIConfig(
        {
          entryPoints: [topLevelAwaitPath],
          outfile: join(root, 'top-level-await.cjs'),
          format: 'cjs',
          logLevel: 'silent',
        },
        'web'
      )
    ).rejects.toThrow('Top-level await is currently not supported with the "cjs"')
  })

  test('resolves a relative config from the process root when the adapter root differs', () => {
    expect(
      getThestralUIConfigPathFromOptionsConfig(
        './tests/lib/thestralui.config.cjs',
        join(root, 'adapter-root')
      )
    ).toBe(join(process.cwd(), 'tests/lib/thestralui.config.cjs'))
  })
})
