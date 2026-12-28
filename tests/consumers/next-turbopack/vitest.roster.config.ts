// The package's unit command selects *.unit.test.ts. Collect its other CLI suite separately.
import { defineConfig, mergeConfig } from 'vitest/config'
import unit from './vitest.config'

export default mergeConfig(
  unit,
  defineConfig({ test: { include: ['tests/turbopack.test.ts'] } })
)
