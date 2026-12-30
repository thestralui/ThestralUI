import { dirname, relative, resolve } from 'node:path'
import { mergeConfig, defineConfig } from 'vitest/config'
import config from '../../support/vite-plugin-internal/src/vite.config'

const ui = resolve(import.meta.dirname, '../../../packages/ui/src')

// The suite exercises private renderers directly. Keep their config, contexts
// and ports on the same instance as the consumer entry and its setup.
export default mergeConfig(
  config,
  defineConfig({
    plugins: [
      {
        name: 'navigation-runtime',
        enforce: 'pre',
        async resolveId(id, importer) {
          if (!importer || !id.startsWith('.')) return
          const path = relative(ui, resolve(dirname(importer), id))
          if (path.endsWith('/navigation-tabs/tabs.js')) {
            return resolve(ui, path.slice(0, -3) + '.tsx')
          }
          // Explicit browser tab imports exercise the drawn branches even in
          // the native projects. Preserve their browser implementation siblings.
          if (importer.endsWith('/navigation-tabs/tabs.tsx')) {
            if (
              path.endsWith('/navigation-sidebar.parts') ||
              path.endsWith('/navigation-split-view.parts')
            ) {
              return resolve(ui, path + '.tsx')
            }
            if (
              path.endsWith('/scroll-focus-region') ||
              path.endsWith('/navigation-colors')
            ) {
              return resolve(ui, path + '.ts')
            }
          }
        },
      },
    ],
  })
)
