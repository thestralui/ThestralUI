/// <reference types="vitest" />

import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

export const requireResolve =
  'url' in import.meta ? createRequire(import.meta.url).resolve : require.resolve

export function getConfig(thestraluiPlugin: any) {
  const isNative =
    !process.env.DISABLE_REACT_NATIVE &&
    !process.env.DISABLE_NATIVE_TEST &&
    process.env.THESTRALUI_TARGET !== 'web'

  const nativeExtensions =
    process.env.TEST_NATIVE_PLATFORM === 'ios' ||
    // tvOS uses iOS-specific file extensions (Platform.OS === 'ios' per react-native-tvos)
    process.env.TEST_NATIVE_PLATFORM === 'tvos'
      ? [
          '.ios.ts',
          '.ios.tsx',
          '.ios.js',
          '.ios.jsx',
          '.native.tsx',
          '.native.ts',
          '.native.js',
          '.native.jsx',
          '.cjs',
          '.js',
          '.ts',
          '.jsx',
          '.tsx',
          '.json',
        ]
      : process.env.TEST_NATIVE_PLATFORM === 'androidtv'
        ? [
            // Android TV uses Android-specific file extensions (Platform.OS === 'android' per react-native-tvos)
            '.android.ts',
            '.android.tsx',
            '.android.js',
            '.android.jsx',
            '.native.tsx',
            '.native.ts',
            '.native.js',
            '.native.jsx',
            '.cjs',
            '.js',
            '.ts',
            '.jsx',
            '.tsx',
            '.json',
          ]
        : [
            '.native.tsx',
            '.native.ts',
            '.native.js',
            '.native.jsx',
            '.ios.ts',
            '.ios.tsx',
            '.ios.js',
            '.ios.jsx',
            '.cjs',
            '.js',
            '.ts',
            '.jsx',
            '.tsx',
            '.json',
          ]

  return defineConfig({
    plugins: [
      // Internal fixtures import the implementation to inspect its state.
      // Use the instance installed by the consumer entry for shared contexts.
      {
        name: 'shared-renderer',
        enforce: 'pre',
        async resolveId(id, importer) {
          if (
            !importer ||
            !id.startsWith('.') ||
            (!importer.includes('/packages/ui/src/') &&
              !id.includes('/packages/ui/src/') &&
              !id.endsWith('/setup/positioning/index'))
          )
            return
          const root = resolve(import.meta.dirname, '../../../../packages')
          const source = relative(root, resolve(dirname(importer), id))
          if (source === 'thestralui/src/setup/positioning/index') {
            return join(
              root,
              'thestralui/dist/esm/setup/positioning/index' +
                (isNative ? '.native.js' : '.mjs')
            )
          }
          if (/^ui\/src\/(runtime|styling|hooks|behaviors)\//.test(source)) {
            return this.resolve(
              '@thestralui/ui/' + source.slice('ui/src/'.length),
              importer,
              { skipSelf: true }
            )
          }
        },
      } satisfies Plugin,

      thestraluiPlugin({
        components: ['thestralui'],
        config: './thestralui.config.ts',
        disableResolveConfig: isNative,
        disableWatchThestralUIConfig: true,
        disable: true,
      }),

      {
        name: 'native-test',
        // Transform static dependencies in parallel as each importer is requested.
        // Dynamic entries stay cold and still execute in the worker's own graph.
        configEnvironment(name) {
          if (isNative && name === 'client') {
            return { dev: { preTransformRequests: true } }
          }
        },
        async config() {
          if (isNative) {
            return {
              resolve: {
                // 'react-native', breaks because vitest isnt doing .native.js :/
                conditions: ['react-native', 'require', 'default'],
                extensions: nativeExtensions,
              },

              optimizeDeps: {
                include: ['thestralui/styling'],
                extensions: nativeExtensions,
                jsx: 'automatic',
              },
            }
          }
        },
      } satisfies Plugin,
    ].filter(Boolean),

    define: {
      'process.env.THESTRALUI_TARGET': JSON.stringify(process.env.THESTRALUI_TARGET),
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
      // otherwise react logs Download the React DevTools for a better development experience: https://reactjs.org/link/react-devtools
      __REACT_DEVTOOLS_GLOBAL_HOOK__: '({ isDisabled: true })',
    },

    resolve: {
      // Linked list packages must share the renderer’s React dispatcher.
      dedupe: ['react', 'react-dom', 'use-sync-external-store'],
      alias: isNative
        ? [
            {
              find: /^react-native-reanimated$/,
              replacement: requireResolve('react-native-reanimated/src/mock.ts'),
            },
            {
              find: /^react-native-worklets$/,
              replacement: requireResolve('react-native-worklets/lib/module/mock.js'),
            },
            {
              find: /^react-native\/Libraries\/Pressability\/usePressability$/,
              replacement: requireResolve('@thestralui/test-native/pressability'),
            },
            {
              find: /^react-native\/Libraries\/Components\/View\/ReactNativeStyleAttributes$/,
              replacement: requireResolve('@thestralui/test-native/styleAttributes'),
            },
            {
              find: /^react-native$/,
              replacement: requireResolve('@thestralui/test-native'),
            },
            {
              // the whole deep path: a prefix match would splice the rest of
              // the import onto the fake module's file path.
              find: /^react-native\/.*$/,
              replacement: requireResolve('@thestralui/test-native'),
            },
          ]
        : {
            'react-native': '@thestralui/web/react-native-compat/index',
          },
    },

    test: {
      // for compat with some jest libs (like @testing-library/jest-dom)
      globals: true,
      setupFiles: [
        join(__dirname, 'test-setup.ts'),
        ...(isNative
          ? [
              join(__dirname, 'test-setup-native.cjs'),
              join(__dirname, 'test-setup-native.ts'),
            ]
          : []),
      ],
      // happy-dom has issues with components-test
      environment: process.env.TEST_ENVIRONMENT || 'happy-dom',
      include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
      server: {
        deps: {
          inline: [
            /@legendapp\/list/,
            /react-native-enriched-html/,
            ...(isNative ? [/react-native-(?:reanimated|worklets)/] : []),
          ],
        },
      },
      // increase teardown timeout to avoid worker cleanup issues
      teardownTimeout: 10000,
    },
  })
}
