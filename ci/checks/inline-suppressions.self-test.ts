import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fingerprint } from '../../scripts/lib/exceptions'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

withSourceFixture('inline-suppressions', (root) => {
  const name = 'inline-suppressions'
  const file = join(root, 'test.tsx')
  const path = 'test.tsx'
  const rule = '@ts-ignore'
  const entries = [
    {
      fingerprint: fingerprint(
        { path, rule, snippet: '@ts-ignore\nconst oldSite = missing' },
        1
      ),
      path,
      rule,
      owner: 'thestral-ui',
      reason: 'The fixture keeps a legacy type diagnostic at oldSite.',
      expires: '2027-03-01',
    },
  ]
  mkdirSync(join(root, 'ci/baselines'), { recursive: true })
  writeFileSync(
    join(root, 'ci/baselines', name + '.json'),
    JSON.stringify({ entries })
  )
  writeFileSync(
    file,
    [
      "const text = '// @ts-ignore'",
      'const example = `/* eslint-disable */`',
      'const jsx = <div>// oxlint-disable-line</div>',
      '// Documentation refers to @ts-expect-error here.',
      '// @ts-ignore',
      'const oldSite = missing',
    ].join('\n')
  )
  const run = () => runFixtureGate(root, [name])
  const clean = run()
  assert.equal(clean.status, 0, clean.output)

  const directives = [
    '// eslint-disable-next-line no-debugger',
    'debugger // oxlint-disable-line no-debugger',
    '/* eslint-disable */',
    '/* oxlint-disable no-unused-vars */',
    '/* eslint no-debugger: "off" */',
    '/* @ts-nocheck */',
    '// @ts-ignore',
    'const otherSite = missing',
    '/// @ts-ignore',
    'const tripleSlash = missing',
    '/**\n * @ts-expect-error\n */',
  ]
  writeFileSync(file, directives.join('\n'))
  const seeded = run()
  assert.equal(seeded.status, 1, seeded.output)
  assert.match(seeded.output, /\[@ts-ignore\] @ts-ignore\nconst otherSite/)
  proveGateRejection(name, clean, seeded, /\[@ts-ignore\] @ts-ignore\nconst otherSite/)
  assert.ok(seeded.output.includes('stale test.tsx'), seeded.output)
  for (const rule of [
    'eslint-disable-next-line',
    'oxlint-disable-line',
    'eslint-disable',
    'oxlint-disable',
    'eslint',
    '@ts-nocheck',
    '@ts-ignore',
    '@ts-expect-error',
  ]) {
    assert.ok(seeded.output.includes('[' + rule + ']'), seeded.output)
  }
})
console.log('PASS inline-suppressions seeded fixture')
