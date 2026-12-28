import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { proveGateRejection } from './self-test'

const file = 'code/ui/button/Button.test.ts'
const source = "test('click', () => { expect(button).toBe(true) })"
const roster = 'repo/ci/gates/test-roster.json'
const matrix = { vitest: { web: { [file]: ['click', 'type'] } } }
const workflow = '.github/workflows/checks.yml'
const job =
  'jobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: bun run check\n'
const cases: [string, string, string | null, RegExp][] = [
  ['tests/web/Screenshot.png', 'original', 'substitute', /binary-baseline/],
  [
    'repo/ci/probes/example.gate.ts',
    'if (!valid) throw Error("invalid")',
    'export const valid = true',
    /gate-check/,
  ],
  [
    'code/policy/rules/size.ts',
    'export const findings = valid ? [] : [1]',
    'export const findings = []',
    /gate-check/,
  ],
  [
    file,
    source,
    source.replace('expect(button).toBe(true)', 'if (false) expect(button).toBe(true)'),
    /assertion/,
  ],
  [file, source, source + '\ntest.only("focus", () => {})', /skipped-focused-test/],
  ['tests/e2e/native/X.test.kt', 'assertEquals(a, 1)', 'assertEquals(a, 2)', /assertion/],
  [
    'tests/e2e/native/X.test.java',
    'assertEquals(\n  42,\n  actual);',
    'assertEquals(\n  0,\n  actual);',
    /assertion/,
  ],
  [
    'package.json',
    '{"scripts":{"check":"lint"}}',
    '{"scripts":{"check":"lint || true"}}',
    /script-command/,
  ],

  [file, source, null, /protected-file/],
  [file, source, source.replace('click', 'hover'), /registration/],
  [file, source, 'if (false) {' + source + '}', /registration/],
  [
    file,
    "it.each([1])('click %s', () => {})",
    "it.each([1])('click', () => {})",
    /registration/,
  ],
  [file, source, source.replace('toBe(true)', 'toBeDefined()'), /assertion/],
  [file, source, source.replace('test(', 'test.skip('), /skipped-focused-test/],
  [file, source, source + '\njest.retryTimes(2)', /retry/],
  ['playwright.config.ts', 'config.retries = 0', 'config.retries = 1', /retry/],
  [
    'code/ui/button/Button.tsx',
    'export const x = 1',
    '// @ts-expect-error\nexport const x = 1',
    /suppression/,
  ],
  [
    roster,
    JSON.stringify(matrix),
    '{"vitest":{"web":{"code/ui/button/Button.test.ts":["click"]}}}',
    /registration/,
  ],
  ['apps/benchmarks/size-baseline.json', '{"gzip":12}', '{"gzip":13}', /limit/],
  [
    'apps/benchmarks/size-baseline.json',
    '{"gzip":12}',
    '{"gzip":12,"other":2}',
    /baseline/,
  ],
  [
    'apps/benchmarks/size-baseline.json',
    '{"gzip":12}',
    '{"gzip":12,"commit":"main","tree":"latest"}',
    /Invalid size measurement/,
  ],
  [
    'repo/ci/probes/junit.py',
    'if skipped:\n    raise ValueError("skipped")',
    'if False:\n    raise ValueError("skipped")',
    /gate-check/,
  ],
  ['repo/ci/gates/budget.yml', 'limits:\n  js: 10', 'limits: {}', /limit/],
  ['repo/ci/check-size.ts', 'const SLACK = 4', 'const SLACK = 5', /limit/],
  [
    '.oxlintrc.json',
    '{"rules":{"foo":"error"}}',
    '{"rules":{"foo":"warn"}}',
    /lint-rule/,
  ],
  [
    '.oxlintrc.json',
    '{"ignorePatterns":[]}',
    '{"ignorePatterns":["code/**"]}',
    /suppression/,
  ],
  ['repo/ci/check.sh', 'bun test\n', 'echo ok\n', /shell-command/],
  ['repo/ci/check.sh', 'wait "$pid"', 'wait "$pid" || return 0', /shell-command/],
  [
    'tests/e2e/maestro/expo-go/flows/Theme.yaml',
    'appId: app\n---\n- launchApp',
    null,
    /protected-file/,
  ],
  [
    'tests/e2e/maestro/expo-go/flows/Theme.yaml',
    'appId: app\n---\n- assertVisible: Test',
    'appId: app\n---\n- assertVisible: Wrong',
    /assertion/,
  ],
  [
    '.oxfmtrc.jsonc',
    '{// format\n"ignorePatterns":[],}',
    '{"ignorePatterns":["code/**"],}',
    /suppression/,
  ],
  [workflow, job, job.replace('checkout@v4', 'checkout@main'), /workflow-action/],
  [
    workflow,
    job.replace('checkout@v4', 'checkout@v4\n        with:\n          ref: base'),
    job.replace('checkout@v4', 'checkout@v4\n        with:\n          ref: head'),
    /workflow-action/,
  ],
  [workflow, job, job.replace('bun run check', 'true'), /workflow-command/],
  [
    workflow,
    job,
    job.replace('- run:', '- continue-on-error: true\n        run:'),
    /workflow-command/,
  ],
  [workflow, job, 'jobs: {}', /workflow-job/],
  [workflow, job, 'null', /workflow-job/],
  [
    workflow,
    job.replace(
      '- run: bun run check',
      '- uses: runner@v1\n        with:\n          script: bun run check'
    ),
    job.replace(
      '- run: bun run check',
      '- uses: runner@v1\n        with:\n          script: true'
    ),
    /workflow-command/,
  ],
  ['repo/ci/baselines/old.json', '{"entries":[]}', '{"entries":[{}]}', /baseline/],
  [
    '.github/CODEOWNERS',
    '/gates/ @thestralui/maintainers\n',
    '/gates/ @outsider\n',
    /code-owner/,
  ],
  [
    'tests/packed-consumers/native/device/index.js',
    'const app = <View />; expect(size).toBe(48)',
    'const app = <View />; expect(size).toBe(24)',
    /assertion/,
  ],
]

function fixture(run: (base: string, candidate: string) => void) {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-weakening-'))
  const base = join(root, 'base')
  const candidate = join(root, 'candidate')
  try {
    mkdirSync(base)
    mkdirSync(candidate)
    run(base, candidate)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

function put(root: string, path: string, body: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), body)
}

function judge(base: string, candidate: string) {
  const result = spawnSync(
    process.execPath,
    [
      join(import.meta.dir, 'no-weakening.gate.ts'),
      '--base-directory',
      base,
      '--candidate',
      candidate,
    ],
    { encoding: 'utf8' }
  )
  if (result.error) throw result.error
  return { status: result.status, output: result.stdout + result.stderr }
}

test.each(cases)(
  'the trusted judge rejects weakening in %s (case %#)',
  (path, before, after, diagnostic) => {
    fixture((base, candidate) => {
      put(base, path, before)
      put(candidate, path, before)
      const clean = judge(base, candidate)
      if (after === null) rmSync(join(candidate, path))
      else put(candidate, path, after)
      proveGateRejection('no-weakening', clean, judge(base, candidate), diagnostic)
    })
  },
  60_000
)

test('source, roster, baseline and lint policy may tighten', () => {
  fixture((base, candidate) => {
    put(base, file, source)
    put(
      candidate,
      file,
      source.replace("'click'", '"click"') +
        "\ntest('keyboard', () => expect(true).toBe(true))"
    )
    put(base, roster, JSON.stringify(matrix))
    put(
      candidate,
      roster,
      JSON.stringify({ vitest: { web: { [file]: ['type', 'click', 'keyboard'] } } })
    )
    put(base, 'repo/ci/gates/size-budget.yaml', 'limits:\n  gzip: 12')
    put(candidate, 'repo/ci/gates/size-budget.yaml', 'limits:\n  gzip: 11')
    put(base, '.oxlintrc.json', '{"rules":{"foo":"warn"}}')
    put(candidate, '.oxlintrc.json', '{"rules":{"foo":"error"}}')
    put(base, 'apps/benchmarks/size-baseline.json', '{"gzip":12}')
    put(
      candidate,
      'apps/benchmarks/size-baseline.json',
      JSON.stringify({ gzip: 10, commit: '1'.repeat(40), tree: '2'.repeat(40) })
    )
    put(base, 'package.json', '{"scripts":{"test:run":"vitest --retry=2 --run"}}')
    put(candidate, 'package.json', '{"scripts":{"test:run":"vitest --run"}}')
    put(base, 'repo/ci/check.sh', 'wait "$pid"')
    put(candidate, 'repo/ci/check.sh', 'wait "$pid" || return $?')
    put(
      base,
      'tests/consumers/conditional.test.ts',
      "describe.runIf(enabled)('settings', () => " + source + ')'
    )
    put(
      candidate,
      'tests/consumers/conditional.test.ts',
      "if (enabled) { describe('settings', () => " + source + ') }'
    )
    put(
      base,
      'tests/consumers/table.test.ts',
      "it.each([{ name: 'a' }])('click name', () => expect(1).toBe(1))"
    )
    put(
      candidate,
      'tests/consumers/table.test.ts',
      "it.each([{ name: 'a' }])('click $name', () => expect(1).toBe(1))"
    )
    const result = judge(base, candidate)
    expect(result.status, result.output).toBe(0)
    chmodSync(join(candidate, file), 0o755)
    proveGateRejection('no-weakening', result, judge(base, candidate), /protected-mode/)
  })
})

test('a candidate judge is inert input to the trusted judge', () => {
  fixture((base, candidate) => {
    put(base, file, source)
    put(candidate, file, source.replace('expect(button).toBe(true)', ''))
    put(
      candidate,
      'repo/ci/probes/no-weakening.gate.ts',
      "throw new Error('candidate code ran')"
    )
    const result = judge(base, candidate)
    expect(result.status).toBe(1)
    expect(result.output).toContain('assertion')
    expect(result.output).not.toContain('candidate code ran')
  })
})
