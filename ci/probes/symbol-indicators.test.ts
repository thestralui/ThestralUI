import { expect, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'
import { symbolViolations } from './symbol-indicators.gate'

test('recognizes text, attributes, templates, escapes and translated indicators', () => {
  const source =
    'const label="Filters \\uFE40"; const menu=<Chip title="Menu &#x2304;">See all &rsaquo;</Chip>; const status=`Next ${label} ❯`;'
  expect(symbolViolations('screen.tsx', source)).toHaveLength(4)
})

test('checks native attributed titles and resource text', () => {
  expect(
    symbolViolations('Header.swift', 'let a = AttributedString(title + " \\u{FE40}")')
  ).toHaveLength(1)
  expect(symbolViolations('Chip.kt', 'val label = """Filters ⌄"""')).toHaveLength(1)
  expect(
    symbolViolations(
      'strings.xml',
      '<resources><string name="back">&#x2039;</string></resources>'
    )
  ).toHaveLength(1)
})

test('allows ordinary punctuation, comments and symbol names', () => {
  expect(
    symbolViolations(
      'screen.tsx',
      '/* title › */ const el=<Row title="Loading…" icon="chevron.down">16 × 20</Row>'
    )
  ).toEqual([])
  expect(symbolViolations('price.tsx', 'const line = count + " × " + price')).toEqual([])
  expect(symbolViolations('screen.tsx', 'const line = "See" + " all ›"')).toHaveLength(1)
  expect(symbolViolations('screen.tsx', '<Button title="Next &rarr;" />')).toHaveLength(1)
  expect(
    symbolViolations(
      'Header.swift',
      '// Filters ﹀\nlet symbol = UIImage(systemName: "chevron.down")'
    )
  ).toEqual([])
})

test('rejects a planted native title via the root gate runner', () => {
  withSourceFixture('symbol-indicators', (root) => {
    const dir = join(root, 'packages/integrations/native/example/ios')
    mkdirSync(dir, { recursive: true })
    const source = join(dir, 'LocalTitle.swift')
    writeFileSync(source, 'let title = AttributedString("Location")')
    const clean = runFixtureGate(root, ['symbol-indicators'])
    writeFileSync(source, 'let title = AttributedString("Location ﹀")')
    proveGateRejection(
      'symbol-indicators',
      clean,
      runFixtureGate(root, ['symbol-indicators']),
      /LocalTitle\.swift:1.*Location ﹀/
    )
  })
})

test('checks shared label modules without JSX and generated CSS text', () => {
  expect(
    symbolViolations(
      'packages/content/icons/src/copy.tsx',
      'export const label = "Places ▸"'
    )
  ).toHaveLength(1)
  expect(symbolViolations('theme.css', '.more::after {content: "\\203a"}')).toHaveLength(
    1
  )
  expect(
    symbolViolations('trace.tsx', 'const label = "Places ▸"; console.debug(label)')
  ).toEqual([])
  expect(
    symbolViolations(
      'screen.tsx',
      'const label = "Places ▸"; console.debug(label); show(label)'
    )
  ).toHaveLength(1)
})
