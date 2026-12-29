// render-loop cost of the style split, refereeing hot-path changes. run with:
//   THESTRALUI_TARGET=web npx vitest --run \
//     --config ../../packages/vite-plugin-internal/src/vite.config.ts \
//     renderLoopBench.web.test.tsx

import { beforeAll, expect, test } from 'vitest'

import config from '@thestralui/test-config'
import { View, createThestralUI } from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'

beforeAll(() => {
  createThestralUI(config.getDefaultThestralUIConfig())
})

const cases: Record<string, Record<string, any>> = {
  'numbers only (plain path)': { width: 100, height: 100, opacity: 0.5 },
  'clause-free strings (base-only programs)': {
    backgroundColor: 'red',
    paddingTop: '10px',
    width: '100px',
  },
  'clause program (hover)': { backgroundColor: 'red hover:blue' },
  'transform numerics (family programs)': { x: 10, y: 20, scale: 2 },
}

// 88,000 measured calls plus warmup: about 2 s on the Studio and 5.4 s on a
// laptop under the full suite, so the default 5 s limit fails on slower hosts.
// The assertion does not depend on time; the limit only bounds the loop.
test('render-loop split cost', { timeout: 60_000 }, () => {
  const results: string[] = []
  for (const [name, props] of Object.entries(cases)) {
    // warmup fills the parse and lowered-program caches: steady-state is what
    // a render pays
    for (let index = 0; index < 2000; index++) simplifiedGetSplitStyles(View, props)
    const iterations = 20000
    const start = performance.now()
    for (let index = 0; index < iterations; index++) {
      simplifiedGetSplitStyles(View, props)
    }
    const elapsed = performance.now() - start
    results.push(`${name}: ${((elapsed / iterations) * 1e6).toFixed(0)} ns/op`)
  }
  console.info(`\n${results.join('\n')}\n`)
  expect(results.length).toBe(Object.keys(cases).length)
})
