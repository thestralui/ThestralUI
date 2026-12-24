import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  baselinePath,
  enforceAppCeiling,
  type DefaultAppReference,
} from '../../code/comparisons/check-default-app.mjs'
import type { Gate } from './run'
import { readBaseBudget } from './web-budget-base'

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
    const candidate = JSON.parse(readFileSync(baselinePath, 'utf8'))
    enforceAppCeiling(
      'coldGzip',
      receipt.coldGzip,
      candidate,
      readBaseBudget(baselinePath) as DefaultAppReference | undefined
    )
    return {
      violations: [],
      notes: [
        `Chromium received ${receipt.assets.length} assets once, ${receipt.coldGzip} encoded bytes, with matching decoded sizes.`,
      ],
    }
  },
} satisfies Gate
