import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'

const name = 'core-lint'
withSourceFixture(name, (root) => {
  copyFileSync(
    join(import.meta.dir, '../../../.oxlintrc.json'),
    join(root, '.oxlintrc.json')
  )
  const dir = join(root, 'code/core/example/src')
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    join(dir, 'Clean.tsx'),
    `import { useState } from 'react'
export function Example({ title }: { title: string }) {
  const [value] = useState(title)
  return <button type="button">{value}</button>
}
`
  )
  const clean = runFixtureGate(root, [name])
  writeFileSync(
    join(dir, 'Broken.tsx'),
    `import { useEffect, useState } from 'react'
export function Example({ title }: { title: string }) {
  const unused: number = 123
  title as string
  useEffect(() => { document.title = title }, [])
  if (title == 'skip') return null
  const [value] = useState(title)
  return <><button>{value}</button><iframe src="/frame" /></>
}
`
  )
  const seeded = runFixtureGate(root, [name])
  assert.equal(seeded.status, 1, seeded.output)
  proveGateRejection(name, clean, seeded, /Broken\.tsx:.*\[eslint\(eqeqeq\)\]/)
  assert(!seeded.output.includes('Clean.tsx'), seeded.output)
  for (const rule of [
    'eqeqeq',
    'rules-of-hooks',
    'exhaustive-deps',
    'button-has-type',
    'iframe-missing-sandbox',
    'no-unused-vars',
    'no-unused-expressions',
  ]) {
    assert(seeded.output.includes(`(${rule})]`), seeded.output)
  }
})
