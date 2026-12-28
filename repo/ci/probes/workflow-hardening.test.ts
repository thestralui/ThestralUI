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
    await mkdir('repo/ci/probes', { recursive: true })
    const gateFile = gate.name + '.gate.ts'
    await symlink(join(import.meta.dir, gateFile), join('repo/ci/probes', gateFile))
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

test('the only hosted job is the restricted Studio result signer', async () => {
  const files = [...new Bun.Glob('*.{yml,yaml}').scanSync('.github/workflows')]
  expect(files).toEqual(['cie-block.yml'])
  const workflow = Bun.YAML.parse(
    await Bun.file('.github/workflows/cie-block.yml').text()
  ) as { jobs: Record<string, { permissions: Record<string, string> }> }
  expect(Object.keys(workflow.jobs)).toEqual(['sign'])
  expect(workflow.jobs.sign.permissions).toEqual({ 'id-token': 'write' })
  expect((await gate.run()).violations).toEqual([])
})
