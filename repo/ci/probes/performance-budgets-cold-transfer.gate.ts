import { execFileSync } from 'node:child_process'
import { enforceAppCeiling } from '../../code/comparisons/check-default-app.mjs'
import type { Gate } from './run'
import { readStarterBudgets } from './web-size-policy'

export default {
  name: 'performance-budgets-cold-transfer',
  description:
    'Serve production gzip assets to a fresh Chromium page, interact and verify every response.',
  async run() {
    const receipt = JSON.parse(
      execFileSync('node', ['code/comparisons/check-default-app.mts', 'cold'], {
        encoding: 'utf8',
      })
    )
    const { candidate, base } = readStarterBudgets()
    enforceAppCeiling('coldGzip', receipt.coldGzip, candidate, base)
    return {
      violations: [],
      notes: [
        `Chromium received ${receipt.assets.length} assets once, ${receipt.coldGzip} encoded bytes, with matching decoded sizes.`,
      ],
    }
  },
} satisfies Gate
