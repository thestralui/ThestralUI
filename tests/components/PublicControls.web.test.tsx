import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import * as controls from 'thestralui'

const inventory: { id: string; exports: string[] }[] = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../docs/components/inventory.json'), 'utf8')
)

test.each([
  ['alert', 'Alert'],
  ['aspect-ratio', 'AspectRatio'],
  ['badge', 'Badge'],
  ['breadcrumbs', 'Breadcrumbs'],
  ['chip', 'Chip'],
  ['chip', 'TagGroup'],
  ['empty', 'Empty'],
  ['fast-list', 'FastList'],
  ['kbd', 'Kbd'],
  ['skeleton', 'Skeleton'],
] as const)('the package and %s inventory expose %s', (family, name) => {
  expect(controls[name]).toBeDefined()
  const record = inventory.find(({ id }) => id === family)
  expect(record?.exports).toContain('thestralui:' + name)
})
