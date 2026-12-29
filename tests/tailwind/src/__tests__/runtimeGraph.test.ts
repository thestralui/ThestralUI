import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { describe, expect, test } from 'vitest'

const require = createRequire(import.meta.url)
const repositoryRoot = new URL('../../../../', import.meta.url).pathname

async function bundledInputs(
  entry: string,
  native = false,
  platform: 'browser' | 'node' | 'neutral' = native ? 'neutral' : 'browser'
) {
  const result = await build({
    absWorkingDir: repositoryRoot,
    entryPoints: [entry],
    bundle: true,
    write: false,
    metafile: true,
    platform,
    // Test the published exports. Workspace paths resolve package directories
    // directly and would select the CommonJS main instead of the native export.
    tsconfigRaw: {},
    // Neutral builds need an explicit main field for Expo's legacy invariant dependency.
    mainFields: native ? ['main'] : undefined,
    format: 'esm',
    conditions: native
      ? ['react-native', 'import', 'module', 'default']
      : ['browser', 'import', 'module', 'default'],
    logLevel: 'silent',
    external: ['react', 'react/*', 'react-native', 'react-native/*'],
  })
  return Object.keys(result.metafile.inputs).map((file) =>
    resolve(repositoryRoot, file).replaceAll('\\', '/')
  )
}

describe('the shipped frontend runtime graphs', () => {
  test('the compiler fixture reaches the tooling entry', async () => {
    const files = await bundledInputs(
      require.resolve('./fixtures/compilerTooling.ts'),
      false,
      'node'
    )

    expect(
      files.some((file) => file.endsWith('/compiler/dist/esm/static/compilerHost.mjs'))
    ).toBe(true)
    for (const module of [
      'grammar/tooling',
      'parse/valueParser',
      'vocabulary/modifierRegistry',
    ]) {
      expect(
        files.some((file) => file.endsWith(`/core/dist/esm/style/${module}.mjs`)),
        module
      ).toBe(true)
    }
  })

  test.each([
    ['browser', false],
    ['native', true],
  ] as const)(
    'a loaded app with ThemeUpdate and Tailwind keeps compiler tooling out under %s conditions',
    async (_target, native) => {
      const files = await bundledInputs(
        require.resolve('./fixtures/runtimeGraphApp.tsx'),
        native
      )

      expect(
        files.some((file) =>
          file.endsWith(
            native
              ? '/thestralui/dist/esm/entries/tailwind.native.js'
              : '/thestralui/dist/esm/entries/tailwind.mjs'
          )
        )
      ).toBe(true)
      expect(
        files.some((file) =>
          file.endsWith(
            native
              ? '/thestralui/dist/esm/entries/theme-update.native.js'
              : '/thestralui/dist/esm/entries/theme-update.mjs'
          )
        )
      ).toBe(true)
      expect(
        files.some((file) =>
          file.endsWith(
            native
              ? '/core/dist/esm/style/grammar/runtime.native.js'
              : '/core/dist/esm/style/grammar/runtime.mjs'
          )
        )
      ).toBe(true)
      expect(files.filter((file) => file.includes('/devtools/bundlers/vite/'))).toEqual(
        []
      )
      for (const module of [
        'vocabulary/modifiers',
        'parse/scanFlatValue',
        'parse/clauseIdentity',
      ]) {
        expect(
          files.some((file) =>
            file.endsWith(
              `/core/dist/esm/style/${module}${native ? '.native.js' : '.mjs'}`
            )
          ),
          module
        ).toBe(true)
      }
      expect(
        files.filter((file) =>
          /\/core\/dist\/esm\/(?:style\/expand\/families\/backgroundFamily|style\/expand\/families\/borderFamily|style\/expand\/families\/fontShorthand|style\/expand\/families\/geometricShorthand|style\/expand\/families\/textDecorationFamily|style\/expand\/families\/transformFamily|style\/expand\/transition\/transition|style\/expand\/transition\/transitionAlign|style\/expand\/transition\/transitionLegacy|style\/expand\/transition\/transitionNative|style\/grammar\/tooling|style\/grammar\/tooling\/table|style\/parse\/payloadShape|style\/parse\/valueParser|style\/resolve\/capability|style\/resolve\/clauseSources|style\/resolve\/evaluateProgram|style\/resolve\/mergePrograms|style\/resolve\/programEligibility|style\/to-css\/lowerProgram|style\/to-css\/programHash|style\/to-native\/serializePayload|style\/tooling\/candidateTarget|style\/tooling\/toolingAnnotations|style\/tooling\/toolingDiagnostics|style\/tooling\/toolingFormat|style\/vocabulary\/modifierRegistry|toolingRegistry)(?:\.native)?\.(?:mjs|js)$/.test(
            file
          )
        )
      ).toEqual([])
    }
  )

  test('the tailwind root uses the private runtime without regular roots or native setup', async () => {
    const files = await bundledInputs('packages/thestralui/dist/esm/entries/tailwind.mjs')

    expect(
      files.some((file) => file.endsWith('/thestralui/dist/esm/entries/tailwind.mjs'))
    ).toBe(true)
    expect(
      files.some((file) =>
        file.endsWith('/thestralui/dist/esm/setup/internal-runtime.mjs')
      )
    ).toBe(true)
    expect(
      files.some((file) =>
        file.endsWith('/thestralui/dist/esm/setup/styling/internal-runtime.mjs')
      )
    ).toBe(true)
    expect(
      files.filter(
        (file) =>
          file.endsWith('/thestralui/dist/esm/entries/styling.mjs') ||
          file.endsWith('/thestralui/dist/esm/entries/index.mjs') ||
          file.includes('/content/presets/') ||
          file.includes('/thestralui/dist/esm/setup/media/') ||
          file.includes('/cli/dist/esm/to-tailwind/') ||
          file.includes('/bundlers/vite/dist/esm/tailwind') ||
          file.includes('/node_modules/@tailwindcss/') ||
          file.includes('/node_modules/tailwindcss/')
      )
    ).toEqual([])
  })

  test('the regular core root cannot reach the tailwind frontend', async () => {
    const files = await bundledInputs('packages/thestralui/dist/esm/entries/styling.mjs')

    expect(
      files.some((file) => file.endsWith('/thestralui/dist/esm/entries/styling.mjs'))
    ).toBe(true)
    expect(
      files.filter(
        (file) =>
          file.includes('/integrations/styling/tailwind/') ||
          file.includes('/node_modules/@tailwindcss/') ||
          file.includes('/node_modules/tailwindcss/')
      )
    ).toEqual([])
  })
})
