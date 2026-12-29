import { configDefaults, defineConfig } from 'vitest/config'

// Child workspaces own their tests.
export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude,
      'codemod-flat-values/**',
      'to-tailwind/**',
      'helpers-node/**',
    ],
  },
})
