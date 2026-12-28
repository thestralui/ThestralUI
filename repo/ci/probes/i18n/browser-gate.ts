import { spawnSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function runBrowserSpec(spec: string) {
  const output = await mkdtemp(join(tmpdir(), 'thestralui-i18n-browser-'))
  try {
    const result = spawnSync(
      'node',
      [
        require.resolve('@playwright/test/cli'),
        'test',
        '--config=repo/ci/probes/i18n/playwright.config.ts',
        '--project=chromium',
        '--reporter=list',
        '--output',
        output,
        spec,
      ],
      { encoding: 'utf8' }
    )
    if (result.error) throw result.error
    if (result.status !== 0) throw Error(result.stdout + result.stderr)
    const summary = result.stdout.match(/\b\d+ passed\b/)?.[0]
    if (!summary) throw Error(`No passing tests in ${spec}`)
    return { violations: [], notes: [`Headless Chromium: ${summary}`] }
  } finally {
    await rm(output, { recursive: true, force: true })
  }
}
