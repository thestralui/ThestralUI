import { spawnSync } from 'node:child_process'
import type { Gate } from './run'

export default {
  name: 'component-accessibility',
  description: 'Verify shipped field, dialog, toast and reduced-motion behavior.',
  async run() {
    const result = spawnSync('bun', ['run', 'test:a11y'], {
      cwd: 'code/ui/components-test',
      stdio: 'inherit',
    })
    if (result.error) throw result.error
    if (result.status !== 0)
      throw Error(`Component tests failed (${result.signal ?? result.status})`)
    return {
      violations: [],
      notes: ['Web, native and Android accessibility regressions passed.'],
    }
  },
} satisfies Gate
