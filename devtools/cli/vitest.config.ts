import { configDefaults, defineConfig } from 'vitest/config'

// The type-aware flat value fixtures use Bun's test runner.
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'tests/flat-values/**'],
  },
})
