import { execFileSync } from 'node:child_process'
import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import commitSubject from './commit-subject.gate'
import rendererSafety from './renderer-safety.gate'
import { compare } from '../../scripts/lib/exceptions'
import { proveGateRejection, runCanaryProbe } from './self-test'

async function fixture(check: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'security-supply-chain-gate-'))
  try {
    await check(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('production renderer gate rejects seeded network, HTML, evaluation and logging sites', async () => {
  await fixture(async (root) => {
    const dir = join(root, 'code/core/example/src')
    await mkdir(dir, { recursive: true })
    const file = join(dir, 'example.tsx')
    await writeFile(
      file,
      "if (process.env.NODE_ENV === 'development') console.log('dev'); export const X = <b>text</b>"
    )
    expect((await rendererSafety.run(root)).violations).toEqual([])
    const clean = await runCanaryProbe(() => rendererSafety.run(root))
    expect(clean.status, clean.output).toBe(0)
    // Inert source is parsed, never executed.
    await writeFile(
      file,
      [
        'export const network = globalThis["fetch"]',
        'export const dynamic = Function',
        'export const render = (label) => <span dangerouslySetInnerHTML={{ __html: label }} />',
        'export const set = (element, label) => { element.innerHTML = label }',
        'export const log = message => console.info(message)',
      ].join('\n')
    )
    const { violations } = await rendererSafety.run(root)
    proveGateRejection(
      rendererSafety.name,
      clean,
      await runCanaryProbe(() => violations),
      /renderer-evaluation/
    )
    const rejected = compare(violations, { entries: [] }).new.map(
      (finding) => finding.rule
    )
    for (const rule of [
      'renderer-network',
      'renderer-evaluation',
      'renderer-html',
      'renderer-console',
    ])
      expect(rejected).toContain(rule)
  })
})

test('commit-subject gate rejects a hook that accepts an invalid subject', async () => {
  await fixture(async (root) => {
    const dir = join(root, '.githooks')
    await mkdir(dir)
    const hook = join(dir, 'commit-msg')
    await symlink(join(import.meta.dir, '../../.githooks/commit-msg'), hook)
    expect((await commitSubject.run(root)).violations).toEqual([])
    const clean = await runCanaryProbe(() => commitSubject.run(root))
    expect(clean.status, clean.output).toBe(0)
    await unlink(hook)
    await symlink('/usr/bin/true', hook)
    const { violations } = await commitSubject.run(root)
    proveGateRejection(
      commitSubject.name,
      clean,
      await runCanaryProbe(() => violations),
      /commit-subject/
    )
    expect(
      compare(violations, { entries: [] }).new.map((finding) => finding.rule)
    ).toContain('commit-subject')
  })
})

test.each([
  ['development', true, 'true'],
  ['development', false, 'false'],
  ['production', true, 'false'],
] as const)(
  'detects development tools with NODE_ENV=%s and window=%s under CSP',
  (environment, browser, expected) => {
    const moduleUrl = new URL(
      '../../code/core/web/dist/esm/constants/isDevTools.mjs',
      import.meta.url
    ).href
    const program = [
      ...(browser ? ['globalThis.window = globalThis'] : []),
      'const { isDevTools } = await import(process.argv[1])',
      'process.stdout.write(String(isDevTools))',
    ].join('\n')
    const actual = execFileSync(
      'node',
      [
        '--disallow-code-generation-from-strings',
        '--input-type=module',
        '-e',
        program,
        moduleUrl,
      ],
      {
        env: { ...process.env, NODE_ENV: environment },
        encoding: 'utf8',
      }
    )
    expect(actual).toBe(expected)
  }
)
