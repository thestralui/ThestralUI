import { readFile } from 'node:fs/promises'
import { exceedsBudget, requireMetric } from '../../scripts/lib/budget.mjs'
import type { Gate } from './run'

export default {
  name: 'budget-integrity',
  description:
    'Reject invalid metrics and a recorded styled-view size above the accepted ceiling.',
  async run() {
    const path = 'code/comparisons/styled-view-size-baseline.json'
    const data = JSON.parse(await readFile(path, 'utf8'))
    requireMetric(data.raw)
    const violations = exceedsBudget(data.gzip, data.ceiling)
      ? [{ path, rule: 'budget', snippet: `gzip ${data.gzip} exceeds ${data.ceiling}` }]
      : []
    return { violations, notes: [] }
  },
} satisfies Gate
