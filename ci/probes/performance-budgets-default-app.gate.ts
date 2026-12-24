import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  baselinePath,
  checkDefaultApp,
  type DefaultAppReference,
} from '../../code/comparisons/check-default-app.mjs'
import type { Gate } from './run'
import { readBaseBudget } from './web-budget-base'

export default {
  name: 'performance-budgets-default-app',
  description:
    'Enforce starter basket and full cold build gzip ceilings and the exact emitted inputs.',
  async run() {
    const actual: DefaultAppReference = JSON.parse(
      execFileSync('node', ['code/comparisons/check-default-app.mts', 'build'], {
        encoding: 'utf8',
      })
    )
    const candidate: DefaultAppReference = JSON.parse(readFileSync(baselinePath, 'utf8'))
    return {
      violations: checkDefaultApp(
        actual,
        candidate,
        readBaseBudget(baselinePath) as DefaultAppReference | undefined
      ),
      notes: [
        `Starter basket JS + CSS gzip: ${actual.libraryGzip} B with peers external, ${actual.coldGzip} B with peers bundled. Styled-view has ${actual.styledViewInputs.length} contributing inputs.`,
      ],
    }
  },
} satisfies Gate
