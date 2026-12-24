import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import type { Gate } from './run'

export default {
  name: 'renderer-integrity',
  description:
    'Render confidential text and an invalid avatar source in a production React DOM.',
  async run(root = process.cwd()) {
    const result = spawnSync('bun', ['run', 'test:integrity'], {
      cwd: join(root, 'code/ui/components-test'),
      env: { ...process.env, NODE_ENV: 'production' },
      encoding: 'utf8',
    })
    if (result.error) throw result.error
    if (result.status !== 0) throw Error(result.stdout + result.stderr)
    return { violations: [], notes: ['Production DOM integrity regression passed'] }
  },
} satisfies Gate
