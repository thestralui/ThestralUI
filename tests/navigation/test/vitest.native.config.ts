import config from '../../../packages/vite-plugin-internal/src/vite.config'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    {
      name: 'navigation-native-package-exports',
      enforce: 'post',
      config(resolved) {
        // The provider and theme hook must share the installed native runtime.
        if (Array.isArray(resolved.resolve?.alias)) {
          resolved.resolve.alias = resolved.resolve.alias.filter(
            (alias) => alias.replacement !== '@thestralui/core/native-test'
          )
        }
      },
    },
  ],
})
