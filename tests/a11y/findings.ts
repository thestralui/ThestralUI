import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Violation } from '../../../../scripts/lib/exceptions'

export async function reportFindings(violations: Violation[]) {
  const dir = process.env.A11Y_FINDINGS_DIR
  if (!dir) {
    expect(violations).toEqual([])
    return
  }
  const engine = test.info().project.name
  const rows = violations.map((row) => ({
    ...row,
    snippet: `${engine} | ${row.snippet}`,
    message: `${engine} | ${row.message ?? row.snippet}`,
  }))
  await writeFile(join(dir, randomUUID() + '.json'), JSON.stringify(rows), { flag: 'wx' })
}
