import { execFileSync } from 'node:child_process'
import {
  checkDefaultApp,
  type DefaultAppReference,
} from '../../code/comparisons/check-default-app.mjs'
import type { Gate } from './run'
import { readStarterBudgets } from './web-size-policy'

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
    const { candidate, base, mode } = readStarterBudgets()
    return {
      violations: checkDefaultApp(actual, candidate, base, mode),
      notes: [
        `Starter basket JS + CSS gzip: ${actual.libraryGzip} B with peers external, ${actual.coldGzip} B with peers bundled. Styled-view has ${actual.styledViewInputs.length} contributing inputs.`,
      ],
    }
  },
} satisfies Gate
