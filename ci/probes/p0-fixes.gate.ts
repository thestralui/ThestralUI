import { $ } from 'bun'
import type { Gate } from './run'

export default {
  name: 'p0-fixes',
  description: 'Run the native compiler, menu and CLI source-preservation regressions.',
  async run() {
    // The native suites import built workspace packages.
    for (const cwd of [
      'devtools/compiler/static',
      'code/ui/menu',
      'code/ui/context-menu',
    ]) {
      await $`bun run build --skip-types`.cwd(cwd)
    }
    const config = process.cwd() + '/code/packages/vite-plugin-internal/src'
    await $`INCLUDE_CSS_COLOR_NAMES=1 bun x vitest run --config ${config}/vite.config.cjs.ts tests/conditionalLoweringParity.native.test.tsx`.cwd(
      'tests/compiler/static'
    )
    await $`THESTRALUI_TARGET=native TEST_NATIVE_PLATFORM=ios bun x vitest run --config ${config}/vite.config.ts MenuNoAdapter.native.test.tsx`.cwd(
      'code/ui/components-test'
    )
    await $`bun run test tests/buildOutputAround.test.ts`.cwd('devtools/cli')
    return { violations: [], notes: [] }
  },
} satisfies Gate
