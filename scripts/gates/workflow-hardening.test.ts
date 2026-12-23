import { expect, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import gate from './workflow-hardening.gate'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

test('only the sign job in cie-block.yml may request an OIDC token', () => {
  withSourceFixture(gate.name, (root) => {
    const dir = join(root, '.github/workflows')
    mkdirSync(dir, { recursive: true })
    const block = join(dir, 'cie-block.yml')
    const workflow = `on: push
permissions: {}
jobs:
  sign:
    permissions: {id-token: write}
    runs-on: ubuntu-latest
    steps: [{run: echo signed}]
`
    writeFileSync(block, workflow)
    const accepted = runFixtureGate(root, [gate.name])
    expect(accepted.status, accepted.output).toBe(0)
    for (const [original, replacement, expected] of [
      ['sign:', 'shard:', 'shard id-token:write'],
      ['{}', '{id-token: write}', 'workflow id-token:write'],
      ['id-token: write', 'id-token: write, contents: write', 'sign contents:write'],
    ]) {
      writeFileSync(block, workflow.replace(original, replacement))
      const result = runFixtureGate(root, [gate.name])
      expect(result.status, result.output).toBe(1)
      expect(result.output).toContain(`cie-block.yml [token-permissions] ${expected}`)
    }
    writeFileSync(block, workflow)
    writeFileSync(join(dir, 'cie-block.yaml'), workflow)
    const other = runFixtureGate(root, [gate.name])
    expect(other.status, other.output).toBe(1)
    expect(other.output).toContain(
      'cie-block.yaml [token-permissions] sign id-token:write'
    )
  })
})

test('mutable action tags, persisted credentials and excess grants fail the workflow gate', async () => {
  const root = await mkdtemp(join(tmpdir(), 'workflow-hardening-'))
  const cwd = process.cwd()
  try {
    process.chdir(root)
    await mkdir(join(root, '.github/workflows'), { recursive: true })
    await mkdir(join(root, '.github/actions/setup'), { recursive: true })
    const path = join(root, '.github/workflows/check.yml')
    const reference = 'actions/checkout@' + 'a'.repeat(40)
    const workflow = `on: push
permissions: {contents: read}
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: ${reference}
        with: {persist-credentials: false}
      - uses: ./.github/actions/setup
`
    await writeFile(path, workflow)
    const action = join(root, '.github/actions/setup/action.yml')
    await writeFile(action, 'runs: {using: composite, steps: []}')
    await mkdir('scripts/gates', { recursive: true })
    const gateFile = gate.name + '.gate.ts'
    await symlink(join(import.meta.dir, gateFile), join('scripts/gates', gateFile))
    expect((await gate.run()).violations).toEqual([])
    const clean = runFixtureGate(root, [gate.name])
    expect(clean.status, clean.output).toBe(0)
    for (const [clean, unsafe, expected] of [
      [reference, 'actions/checkout@v4', 'action-pin'],
      ['persist-credentials: false', 'persist-credentials: true', 'checkout-credentials'],
      ['permissions: {contents: read}', 'permissions: write-all', 'token-permissions'],
      [
        'runs-on: ubuntu-latest',
        'permissions: {id-token: write}\n    runs-on: ubuntu-latest',
        'token-permissions',
      ],
    ]) {
      await writeFile(path, workflow.replace(clean, unsafe))
      expect((await gate.run()).violations.map((finding) => finding.rule)).toEqual([
        expected,
      ])
    }
    await writeFile(path, workflow)
    await writeFile(action, 'runs: {using: composite, steps: [{uses: actions/cache@v4}]}')
    expect((await gate.run()).violations.map((finding) => finding.rule)).toEqual([
      'action-pin',
    ])
    const result = runFixtureGate(root, [gate.name])
    expect(result.status, result.output).toBe(1)
    expect(result.output).toContain('action-pin')
    proveGateRejection(gate.name, clean, result, /\[action-pin\]/)
  } finally {
    process.chdir(cwd)
    await rm(root, { recursive: true, force: true })
  }
})

test('stable publishing waits for the read-only PR evidence job', async () => {
  const { jobs } = Bun.YAML.parse(
    await Bun.file('.github/workflows/release-packages.yml').text()
  ) as {
    jobs: {
      verify_stable_evidence: {
        permissions: Record<string, string>
        steps: { run?: string }[]
      }
      publish_stable: { needs: string[]; if: string; permissions: Record<string, string> }
    }
  }
  const evidence = jobs.verify_stable_evidence
  expect(evidence.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' })
  expect(
    evidence.steps.some((step: { run?: string }) =>
      step.run?.includes('bun scripts/gates/release-evidence.gate.ts')
    )
  ).toBe(true)
  expect(jobs.publish_stable.needs).toContain('verify_stable_evidence')
  expect(jobs.publish_stable.if).toContain(
    "needs.verify_stable_evidence.result == 'success'"
  )
  expect(jobs.publish_stable.permissions).not.toHaveProperty('pull-requests')
})

test('release workflows require explicit dispatch confirmation for publication', async () => {
  for (const [file, publishers] of [
    ['release-packages.yml', ['beta', 'publish_canary', 'publish_stable']],
    ['release-lsp-binaries.yml', ['publish']],
    ['release-changelog.yml', ['tagged-release']],
  ] as const) {
    const workflow = Bun.YAML.parse(
      await Bun.file('.github/workflows/' + file).text()
    ) as {
      on: { workflow_dispatch: { inputs: { confirm: { default?: string } } } }
      jobs: Record<
        (typeof publishers)[number],
        {
          if: string
          permissions: Record<string, string>
          steps: { run?: string; with?: Record<string, string> }[]
        }
      >
    }
    expect(workflow.on.workflow_dispatch.inputs.confirm.default).not.toBe('publish')
    if (file !== 'release-lsp-binaries.yml')
      expect(Object.keys(workflow.on)).toEqual(['workflow_dispatch'])
    for (const publisher of publishers) {
      const { if: condition, permissions, steps } = workflow.jobs[publisher]
      expect(condition).toContain(
        "github.event_name == 'workflow_dispatch' && inputs.confirm == 'publish'"
      )
      if (file === 'release-changelog.yml') continue
      expect(permissions.packages).toBe('write')
      expect(
        steps.some(
          (step) =>
            step.with?.scope === '@thestralui' &&
            step.with['registry-url'] === 'https://npm.pkg.github.com'
        )
      ).toBe(true)
      if (file === 'release-lsp-binaries.yml') {
        const commands = steps.flatMap(
          (step) => step.run?.match(/^\s*npm publish .+$/gm) ?? []
        )
        expect(commands).toHaveLength(2)
        for (const command of commands)
          expect(command).toContain(
            '--registry https://npm.pkg.github.com --access restricted'
          )
      }
    }
  }
})
