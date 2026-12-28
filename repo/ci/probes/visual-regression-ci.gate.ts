import assert from 'node:assert/strict'
import type { Gate } from './run'

const expected = {
  browsers: ['chromium', 'firefox', 'webkit'],
  hydration: [
    'hydration-drivers.test.ts',
    'motion-hydration.test.ts',
    'ssr-theme.test.ts',
    'tooltip-ssr.test.ts',
    'tooltip-heavy-ssr.test.ts',
  ],
  mode: 'prod',
  checks: ['w09-browser', 'w09-visual', 'w09-next', 'w09-ssr', 'w09-ci'],
}

export default {
  name: 'visual-regression-ci',
  description: 'Require the complete Studio browser and production hydration matrix.',
  async run() {
    const { visual } = await Bun.file('repo/ci/studio.json').json()
    for (const [key, value] of Object.entries(expected))
      assert.deepEqual(visual?.[key], value, 'Invalid Studio visual matrix: ' + key)
    return {
      violations: [],
      notes: [
        'Verified all three browsers, five production hydration specs and five checks.',
      ],
    }
  },
} satisfies Gate
