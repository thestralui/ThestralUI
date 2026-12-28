import { execFileSync } from 'node:child_process'
import type { Gate } from './run'

export default {
  name: 'visual-regression-ssr',
  description:
    'Overlapping ThestralUI streams isolate locale, theme, config, field IDs, refs and edits.',
  async run() {
    const dir = 'repo/ci/probes/fixtures/visual-regression-ssr/'
    const options = {
      env: {
        ...process.env,
        THESTRALUI_TARGET: 'web',
        NODE_ENV: 'test',
        TSX_TSCONFIG_PATH: dir + 'tsconfig.json',
      },
      encoding: 'utf8' as const,
      timeout: 30_000,
    }
    const streams = execFileSync(
      'node',
      ['--import', require.resolve('tsx'), dir + 'server.tsx'],
      options
    )
    const result = execFileSync(
      'node',
      ['--import', require.resolve('tsx'), dir + 'hydrate.tsx'],
      {
        ...options,
        input: streams,
      }
    )
    return {
      violations: JSON.parse(result),
      notes: ['Two live Suspense shells completed and hydrated in reverse order.'],
    }
  },
} satisfies Gate
