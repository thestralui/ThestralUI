import assert from 'node:assert/strict'
import type { Gate } from './run'

const workflowPath = '.github/workflows/visual-regression.yml'
type Job = {
  if?: string
  'runs-on': string
  strategy?: { matrix: { os: string[] } }
  steps: { if?: string; run?: string }[]
}

export default {
  name: 'visual-regression-ci',
  description:
    'Require browser and hydration coverage on PRs, merge groups, nightly builds and manual runs.',
  async run() {
    const workflow = Bun.YAML.parse(await Bun.file(workflowPath).text()) as {
      on: Record<string, unknown>
      jobs: { gates: Job; 'v3-ssr-hydration': Job }
    }
    if (!workflow.on || typeof workflow.on !== 'object' || Array.isArray(workflow.on)) {
      throw new Error('visual-regression requires an explicit event mapping')
    }
    assert.ok(
      !('push' in workflow.on),
      'visual-regression duplicates the main smoke on push'
    )
    for (const event of ['pull_request', 'merge_group', 'workflow_dispatch']) {
      const enabled =
        Object.hasOwn(workflow.on, event) &&
        Object.keys(workflow.on[event] ?? {}).length === 0
      assert.ok(enabled, 'visual-regression must run on every ' + event)
    }
    assert.deepEqual(
      workflow.on.schedule,
      [{ cron: '0 20 * * *' }],
      'visual-regression nightly schedule'
    )
    const matrix = workflow.jobs.gates
    assert.ok(
      !matrix.if && matrix['runs-on'] === '${{ matrix.os }}',
      'unconditional browser matrix'
    )
    assert.ok(
      matrix.steps.some((s) => !s.if && s.run === 'bun run gates:visual-regression'),
      'visual-regression script on each operating system'
    )
    for (const os of ['ubuntu-', 'macos-']) {
      assert.ok(
        matrix.strategy?.matrix.os.some((label) => label.startsWith(os)),
        'missing browser runner ' + os
      )
    }
    const job = workflow.jobs['v3-ssr-hydration']
    assert.ok(!job.if, 'production hydration is branch-filtered')
    const command = job.steps.find(
      (step) => !step.if && step.run?.includes('TEST_MODE=prod')
    )?.run
    for (const file of [
      'hydration-drivers',
      'motion-hydration',
      'ssr-theme',
      'tooltip-ssr',
      'tooltip-heavy-ssr',
    ]) {
      assert.ok(
        command?.includes(file + '.test.ts'),
        'missing production hydration spec ' + file
      )
    }
    return {
      violations: [],
      notes: [
        'Both operating systems and all five production hydration specs are scheduled.',
      ],
    }
  },
} satisfies Gate
